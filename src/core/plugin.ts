/**
 * @file Adds the plugin of rede to Claude Code: in the settings of a project,
 *   where everyone who works on it gets it, or for one person.
 */

import { homedir } from 'node:os';
import path from 'node:path';

import { Problem } from './errors.ts';
import { readText, resolveInside, writeIfChanged } from './files.ts';
import { runOrFail } from './process.ts';
import { isRecord } from './rede.ts';

/**
 * The settings of Claude Code that a project shares.
 */
export const CLAUDE_SETTINGS = '.claude/settings.json';

/**
 * The repository of the plugin, which is also its marketplace.
 */
const REPOSITORY = 'famiglio/rede';

/**
 * The name of the marketplace, as its own file says it.
 */
const MARKETPLACE = 'famiglio';

/**
 * The name of the plugin, with its marketplace.
 */
const PLUGIN = `rede@${MARKETPLACE}`;

/**
 * Installs the plugin for the person, with the command of the rede README.
 * @param cwd - The folder that the person is in.
 * @param env - The environment, for Claude Code.
 */
export async function installForUser(
  cwd: string,
  env: NodeJS.ProcessEnv,
): Promise<void> {
  await runOrFail(
    'claude',
    [
      'plugin',
      'install',
      'rede',
      '--marketplace',
      REPOSITORY,
      '--scope',
      'user',
    ],
    { cwd, env },
  );
}

/**
 * Adds the marketplace and the plugin to the settings of a project. The other
 * settings stay as they are, and a second run changes nothing.
 * @param project - The folder of the project.
 * @returns What happened to the file.
 * @throws {Problem} When the settings are not what Claude Code can read, or
 *   the name of the marketplace belongs to another one.
 */
export async function addToProject(
  project: string,
): Promise<'changed' | 'same'> {
  const file = resolveInside(project, CLAUDE_SETTINGS);
  const text = await readText(file);
  const settings = parseSettings(text);
  const marketplaces = section(settings, 'extraKnownMarketplaces');
  const plugins = section(settings, 'enabledPlugins');
  const known = marketplaces[MARKETPLACE];

  if (known !== undefined && !isOurs(known)) {
    throw new Problem({
      what: `${CLAUDE_SETTINGS} has another marketplace with the name "${MARKETPLACE}".`,
      why: `famiglio needs the one of ${REPOSITORY}, and does not replace yours.`,
      next: 'Remove or rename that marketplace, then run the command again.',
    });
  }

  // Without a change, the file keeps also its spaces.
  if (known !== undefined && plugins[PLUGIN] === true) {
    return 'same';
  }

  const next = {
    ...settings,
    extraKnownMarketplaces: {
      ...marketplaces,
      [MARKETPLACE]: known ?? {
        source: { source: 'github', repo: REPOSITORY },
      },
    },
    enabledPlugins: { ...plugins, [PLUGIN]: true },
  };

  await writeIfChanged(file, text, formatLike(text, next));

  return 'changed';
}

/**
 * Says where Claude Code has the plugin. The settings of the project win over
 * the ones of the person, as in Claude Code.
 * @param project - The folder of the project.
 * @param env - The environment, to find the settings of the person.
 * @returns Where it is on, or `off` or `missing`.
 */
export async function pluginState(
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<'project' | 'user' | 'off' | 'missing'> {
  const shared = await readText(resolveInside(project, CLAUDE_SETTINGS));
  const inProject = section(parseSettings(shared), 'enabledPlugins')[PLUGIN];

  if (typeof inProject === 'boolean') {
    return inProject ? 'project' : 'off';
  }

  const home =
    env['CLAUDE_CONFIG_DIR'] ?? path.join(env['HOME'] ?? homedir(), '.claude');
  const own = await readText(path.join(home, 'settings.json'));
  const forUser = section(
    parseSettings(own, path.join(home, 'settings.json')),
    'enabledPlugins',
  )[PLUGIN];

  if (typeof forUser === 'boolean') {
    return forUser ? 'user' : 'off';
  }

  return 'missing';
}

/**
 * Reads the settings, which can be missing or empty.
 * @param text - The text of the file, if there is one.
 * @param file - The path of the file, for the error.
 * @returns What the file has, or an empty object without a file.
 * @throws {Problem} When they are not a JSON object.
 */
function parseSettings(
  text: string | undefined,
  file = CLAUDE_SETTINGS,
): Record<string, unknown> {
  if (text === undefined || text.trim() === '') {
    return {};
  }

  let data: unknown;

  try {
    data = JSON.parse(text);
  } catch (error) {
    throw wrongSettings(
      error instanceof Error ? error.message : String(error),
      error,
      file,
    );
  }

  if (!isRecord(data)) {
    throw wrongSettings('It is not a JSON object.', undefined, file);
  }

  return data;
}

/**
 * Reads a part of the settings that must be an object.
 * @param settings - All that the file has.
 * @param key - The name of the part.
 * @returns The part, or an empty object when it is missing.
 * @throws {Problem} When it is something else.
 */
function section(
  settings: Record<string, unknown>,
  key: string,
): Record<string, unknown> {
  const value = settings[key] ?? {};

  if (!isRecord(value)) {
    throw wrongSettings(`"${key}" is not an object.`);
  }

  return value;
}

/**
 * Makes the problem of settings that famiglio cannot change safely.
 * @param why - What is wrong in them.
 * @param cause - The original error, if there is one.
 * @param file - The path of the file.
 * @returns An error that tells the person to correct the file.
 */
function wrongSettings(
  why: string,
  cause?: unknown,
  file = CLAUDE_SETTINGS,
): Problem {
  return new Problem({
    what: `famiglio cannot read ${file}.`,
    why,
    next: 'Correct the file, then run the command again.',
    cause,
  });
}

/**
 * Checks that a marketplace is the one of rede.
 * @param marketplace - The entry of the settings.
 * @returns True for the repository of rede.
 */
function isOurs(marketplace: unknown): boolean {
  const source = isRecord(marketplace) ? marketplace['source'] : undefined;

  return (
    isRecord(source) &&
    source['source'] === 'github' &&
    source['repo'] === REPOSITORY
  );
}

/**
 * Writes the settings with the spaces and the line endings of the old text.
 * @param text - The old text, if there is one.
 * @param settings - The new settings.
 * @returns The new text.
 */
function formatLike(text: string | undefined, settings: unknown): string {
  const indent = /^[{\s]*?\n([ \t]+)"/.exec(text ?? '')?.[1] ?? '  ';
  const json = `${JSON.stringify(settings, undefined, indent)}\n`;

  return text?.includes('\r\n') === true ? json.replaceAll('\n', '\r\n') : json;
}
