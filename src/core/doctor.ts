/**
 * @file The checks of `famiglio doctor`. Each one compares a part of the
 *   project with what it should have, and names the command that fixes it.
 *   They only read: nothing in the project changes.
 */

import { readdir, realpath } from 'node:fs/promises';
import path from 'node:path';

import { Problem } from './errors.ts';
import { readText, resolveInside } from './files.ts';
import { pluginState } from './plugin.ts';
import { run } from './process.ts';
import { downloadRede, hashText, isRecord } from './rede.ts';
import { checkSkills, SKILLS } from './skills.ts';
import { readRecord, STANDARDS_FOLDER } from './standards.ts';

/**
 * What a check can find. Only `ok` is not a problem, and `unknown` means that
 * the check could not run.
 */
export type Status = 'ok' | 'missing' | 'old' | 'edited' | 'off' | 'unknown';

/**
 * What `doctor` found about one thing.
 */
export interface Finding {
  /**
   * The part of the project.
   */
  part: 'standards' | 'skills' | 'plugin' | 'versions';
  /**
   * The name of the thing, such as `git-commits` or `node`, or null for the
   * whole part.
   */
  name: string | null;
  /**
   * What the check found.
   */
  status: Status;
  /**
   * The same, for a person.
   */
  message: string;
  /**
   * The command or the action that fixes it, or null when all is well.
   */
  fix: string | null;
}

/**
 * Runs every check, all at the same time.
 * @param project - The folder of the project.
 * @param env - The environment, for the programs.
 * @returns What they found, always in the same order.
 */
export async function diagnose(
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Finding[]> {
  const parts = await Promise.all([
    guard('standards', async () => checkStandards(project, env)),
    guard('skills', async () => checkProjectSkills(project, env)),
    guard('plugin', async () => checkPlugin(project, env)),
    guard('versions', async () => checkVersions(project, env)),
  ]);

  return parts.flat();
}

/**
 * Turns the failure of a check into a finding, so that the other checks still
 * give their results.
 * @param part - The part of the project.
 * @param check - The check to run.
 * @returns What the check found, or why it could not run.
 */
async function guard(
  part: Finding['part'],
  check: () => Promise<Finding[]>,
): Promise<Finding[]> {
  try {
    return await check();
  } catch (error) {
    const isProblem = error instanceof Problem;
    const message = error instanceof Error ? error.message : String(error);

    return [
      {
        part,
        name: null,
        status: 'unknown',
        message: isProblem ? `${message} ${error.why}` : message,
        fix: isProblem ? error.next : 'Run the command again.',
      },
    ];
  }
}

/**
 * Compares the copies of the standards with the latest rede.
 * @param project - The folder of the project.
 * @param env - The environment, for Git.
 * @returns A finding for each standard of the project.
 */
async function checkStandards(
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Finding[]> {
  const record = await readRecord(project);
  const installed = await listStandards(project);
  const names = [...new Set([...record.keys(), ...installed])].toSorted(
    (a, b) => a.localeCompare(b),
  );

  if (names.length === 0) {
    return [
      {
        part: 'standards',
        name: null,
        status: 'missing',
        message: 'The project has no standards of rede.',
        fix: 'famiglio add standards --for all',
      },
    ];
  }

  const rede = await downloadRede(env);
  const latest = new Map(rede.standards.map((entry) => [entry.name, entry]));
  const findings: Finding[] = [];

  for (const name of names) {
    const file = `${STANDARDS_FOLDER}/${name}.md`;
    const text = await readText(resolveInside(project, file));
    const recorded = record.get(name);
    const newest = latest.get(name);
    const found = (
      status: Status,
      message: string,
      fix: string | null,
    ): void => {
      findings.push({ part: 'standards', name, status, message, fix });
    };

    if (newest === undefined) {
      // A page of the project itself is not a copy of rede.
      if (recorded !== undefined) {
        found(
          'old',
          `rede ${rede.version} does not have this standard any more.`,
          `Delete ${file}, and its line in AGENTS.md.`,
        );
      }
    } else if (text === undefined) {
      found('missing', `${file} is missing.`, `famiglio add standards ${name}`);
    } else if (hashText(text) === newest.sha256) {
      found('ok', `It is the one of rede ${rede.version}.`, null);
    } else if (hashText(text) === recorded?.sha256) {
      found(
        'old',
        `It comes from rede ${recorded.version}, and the latest is ${rede.version}.`,
        `famiglio add standards ${name}`,
      );
    } else {
      found(
        'edited',
        recorded === undefined
          ? `famiglio did not write this copy, and it is not the one of rede ${rede.version}: it is old, or somebody edited it.`
          : 'Somebody edited this copy.',
        `Move the changes to ${STANDARDS_FOLDER}/${name}.local.md, then run famiglio add standards ${name} --force`,
      );
    }
  }

  return findings;
}

/**
 * Lists the pages in the folder of the standards, without the changes of the
 * project.
 * @param project - The folder of the project.
 * @returns The names, without the extension.
 */
async function listStandards(project: string): Promise<string[]> {
  try {
    const files = await readdir(resolveInside(project, STANDARDS_FOLDER));

    return files
      .filter((file) => /^[a-z0-9-]+\.md$/.test(file))
      .map((file) => file.slice(0, -'.md'.length));
  } catch (error) {
    // Errors of node:fs carry the code of the system call.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }

    throw error;
  }
}

/**
 * Asks `skills` about each skill of the project.
 * @param project - The folder of the project.
 * @param env - The environment, which can turn the telemetry off.
 * @returns A finding for each skill.
 */
async function checkProjectSkills(
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Finding[]> {
  const skills = await checkSkills(project, env);

  if (skills === undefined || skills.length === 0) {
    return [
      {
        part: 'skills',
        name: null,
        status: 'missing',
        message: 'The project has no agent skills.',
        fix: `famiglio add skills ${SKILLS.join(' ')}`,
      },
    ];
  }

  return skills.map((skill) => {
    const name = String(skill['name']);
    const source = String(skill['source']);
    const ours = SKILLS.find((known) => source === `famiglio/${known}`);
    const update =
      ours === undefined
        ? `npx skills update ${name}`
        : `famiglio add skills ${ours}`;
    const base = { part: 'skills', name } as const;

    if (skill['modified'] === true) {
      return {
        ...base,
        status: 'edited',
        message: `Somebody edited this skill of ${source}. An update loses the changes.`,
        fix:
          ours === undefined
            ? `Undo the changes, or keep them: npx skills check ${name}`
            : `${update} --force`,
      };
    }

    switch (skill['status']) {
      case 'up_to_date': {
        return {
          ...base,
          status: 'ok',
          message: `It is the latest of ${source}.`,
          fix: null,
        };
      }

      case 'outdated': {
        return {
          ...base,
          status: 'old',
          message: `${source} has a newer one.`,
          fix: update,
        };
      }

      case 'missing': {
        return {
          ...base,
          status: 'missing',
          message: 'It is in skills-lock.json, but its files are missing.',
          fix: 'npx skills install',
        };
      }

      default: {
        const reason = skill['error'] ?? skill['reason'] ?? 'no reason given';

        return {
          ...base,
          status: 'unknown',
          message: `skills could not check it: ${String(reason)}`,
          fix: `npx skills check ${name}`,
        };
      }
    }
  });
}

/**
 * Looks for the plugin of rede in the settings of Claude Code.
 * @param project - The folder of the project.
 * @param env - The environment, to find the settings of the person.
 * @returns One finding.
 */
async function checkPlugin(
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Finding[]> {
  const state = await pluginState(project, env);
  const messages = {
    project: 'Claude Code has the plugin of rede in this project.',
    user: 'You have the plugin of rede in all your projects.',
    off: 'The plugin of rede is turned off.',
    missing: 'Claude Code does not have the plugin of rede.',
  };
  const isOk = state === 'project' || state === 'user';

  return [
    {
      part: 'plugin',
      name: 'rede',
      status: isOk ? 'ok' : state,
      message: messages[state],
      fix: isOk ? null : 'famiglio add plugin',
    },
  ];
}

/**
 * Asks rites if Node.js and pnpm are at their latest version.
 * @param project - The folder of the project.
 * @param env - The environment, for rites.
 * @returns A finding for each tool, or one when rites is missing.
 */
async function checkVersions(
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Finding[]> {
  const rites = await findRites(project);

  if (typeof rites !== 'string') {
    return [rites];
  }

  return Promise.all([
    checkVersion('node', ['--lts'], rites, project, env),
    checkVersion('pnpm', [], rites, project, env),
  ]);
}

/**
 * Finds the script of rites in the project. It does not go through pnpm, which
 * can install packages before it runs a command.
 * @param project - The folder of the project.
 * @returns The path of the script, or the finding when there is none.
 */
async function findRites(project: string): Promise<string | Finding> {
  const missing = (message: string, fix: string): Finding => ({
    part: 'versions',
    name: 'rites',
    status: 'missing',
    message,
    fix,
  });
  const manifest = await readJson(resolveInside(project, 'package.json'));
  const isListed = ['dependencies', 'devDependencies'].some((key) => {
    const packages = manifest?.[key];

    return isRecord(packages) && '@famiglio/rites' in packages;
  });

  if (!isListed) {
    return missing(
      'The project does not have rites, which checks the versions of Node.js and pnpm.',
      'pnpm add -D @famiglio/rites',
    );
  }

  const folder = resolveInside(project, 'node_modules/@famiglio/rites');
  const rites = await readJson(path.join(folder, 'package.json'));
  const bin = isRecord(rites?.['bin']) ? rites['bin']['rites'] : undefined;

  return typeof bin === 'string'
    ? realpath(resolveInside(folder, bin))
    : missing(
        'rites is in package.json, but it is not installed.',
        'pnpm install',
      );
}

/**
 * Asks rites about one tool.
 * @param tool - Which one, by the name of its command.
 * @param options - The options that only this tool has.
 * @param rites - The path of the script of rites.
 * @param project - The folder of the project.
 * @param env - The environment, for rites.
 * @returns If the version is the latest, and how to update it.
 */
async function checkVersion(
  tool: 'node' | 'pnpm',
  options: readonly string[],
  rites: string,
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Finding> {
  const args = ['sync', 'version', tool, ...options];
  const result = await run('node', [rites, ...args, '--json'], {
    cwd: project,
    env,
  });
  const answer = parseJson(result.stdout);
  const latest = answer?.['latest'];
  const base = { part: 'versions', name: tool } as const;

  // 0 and 1 are answers. With the others, or without JSON, rites did not run.
  if (typeof latest !== 'string' || (result.code !== 0 && result.code !== 1)) {
    return {
      ...base,
      status: 'unknown',
      message: `rites could not check it: ${result.stderr.trim() || 'it gave no answer that famiglio can read'}`,
      fix: 'Check your connection, and that @famiglio/rites is 0.10.0 or later.',
    };
  }

  if (result.code === 0) {
    return {
      ...base,
      status: 'ok',
      message: `${latest} is the latest.`,
      fix: null,
    };
  }

  const current = isRecord(answer?.['current']) ? answer['current'] : {};
  const versions = Object.entries(current).map(
    ([place, version]) =>
      `${place} has ${version === null ? 'no version' : String(version)}`,
  );

  return {
    ...base,
    status: 'old',
    message: `The latest is ${latest}: ${versions.join(', ')}.`,
    fix: `pnpm exec rites ${args.join(' ')} --fix`,
  };
}

/**
 * Reads a file with a JSON object.
 * @param file - The absolute path of the file.
 * @returns The object, or undefined without one.
 */
async function readJson(
  file: string,
): Promise<Record<string, unknown> | undefined> {
  const text = await readText(file);

  return text === undefined ? undefined : parseJson(text);
}

/**
 * Reads a JSON object.
 * @param text - The text to read.
 * @returns The object, or undefined when the text is something else.
 */
function parseJson(text: string): Record<string, unknown> | undefined {
  try {
    const data: unknown = JSON.parse(text);

    return isRecord(data) ? data : undefined;
  } catch {
    return undefined;
  }
}
