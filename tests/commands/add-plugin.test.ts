/**
 * @file Tests of `famiglio add plugin`, with a fake `claude`: nothing uses the
 *   network, or the settings of the person who runs the tests.
 */

import { existsSync } from 'node:fs';
import {
  chmod,
  mkdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';

import { beforeEach, describe, expect, it } from 'vitest';

import { findProgram } from '../../src/core/process/find-program.ts';
import { runOrFail } from '../../src/core/process/run-or-fail.ts';
import { main } from '../../src/main.ts';
import { collector, DOWN, input, temporaryFolder } from '../helpers.ts';

const SETTINGS = '.claude/settings.json';
const MARKETPLACE = { source: { source: 'github', repo: 'famiglio/rede' } };

/**
 * The folders and the environment of one test.
 */
const place = { bin: '', project: '', env: {} as NodeJS.ProcessEnv };

/**
 * Runs `famiglio add plugin` in the project.
 * @param args - The arguments after `plugin`.
 * @param answers - The lines of a person in a terminal, if there is one.
 * @returns The exit code and what was printed.
 */
async function addPlugin(
  args: string[] = [],
  answers?: string[],
): Promise<{ code: number; stdout: string; stderr: string }> {
  const isTTY = answers !== undefined;
  const stdout = collector(isTTY);
  const stderr = collector(isTTY);
  const code = await main(['add', 'plugin', ...args], {
    stdin: input(isTTY, answers ?? []),
    stdout,
    stderr,
    env: { ...place.env, NO_COLOR: '1' },
    cwd: place.project,
  });

  return { code, stdout: stdout.text, stderr: stderr.text };
}

const settingsFile = (): string => path.join(place.project, SETTINGS);
const readSettings = async (): Promise<string> =>
  readFile(settingsFile(), 'utf8');
const writeSettings = async (text: string): Promise<void> => {
  await mkdir(path.join(place.project, '.claude'), { recursive: true });
  await writeFile(settingsFile(), text);
};
const calls = async (): Promise<string> =>
  readFile(path.join(place.bin, 'calls'), 'utf8');

/**
 * Writes a fake `claude` that notes its arguments.
 * @param end - What it does after that, as shell code.
 */
async function fakeClaude(end = ''): Promise<void> {
  const file = path.join(place.bin, 'claude');

  await writeFile(
    file,
    `#!/bin/sh\necho "$*" >> "${place.bin}/calls"\n${end}\n`,
  );
  await chmod(file, 0o755);
}

describe.skipIf(process.platform === 'win32')('add plugin', () => {
  beforeEach(async () => {
    const root = await temporaryFolder();

    place.bin = path.join(root, 'bin');
    place.project = path.join(root, 'project');
    place.env = { PATH: place.bin, HOME: root, GIT_CONFIG_NOSYSTEM: '1' };
    await mkdir(place.bin);
    await mkdir(place.project);

    // Only git comes from the computer, never the real claude.
    const git = await findProgram('git', process.env['PATH'] ?? '');

    await symlink(git ?? '', path.join(place.bin, 'git'));
    await fakeClaude();
    await runOrFail('git', ['init', '--quiet'], {
      cwd: place.project,
      env: place.env,
    });
  });

  it('adds the plugin to the project without a terminal', async () => {
    const result = await addPlugin();

    expect(result.code).toBe(0);
    expect(result.stdout).toContain('Added the plugin of rede');
    expect(JSON.parse(await readSettings())).toEqual({
      extraKnownMarketplaces: { famiglio: MARKETPLACE },
      enabledPlugins: { 'rede@famiglio': true },
    });
    expect(existsSync(path.join(place.bin, 'calls'))).toBe(false);
  });

  it('keeps the other settings, and their order and spaces', async () => {
    await writeSettings(
      '{\n\t"model": "opus",\n\t"enabledPlugins": {\n\t\t"other@shop": false\n\t},\n\t"extraKnownMarketplaces": {\n\t\t"shop": {}\n\t},\n\t"env": {\n\t\t"A": "1"\n\t}\n}\n',
    );

    const result = await addPlugin();
    const text = await readSettings();

    expect(result.code).toBe(0);
    expect(text).toContain('\n\t"model": "opus",\n');
    expect(Object.keys(JSON.parse(text) as object)).toEqual([
      'model',
      'enabledPlugins',
      'extraKnownMarketplaces',
      'env',
    ]);
    expect(JSON.parse(text)).toEqual({
      model: 'opus',
      enabledPlugins: { 'other@shop': false, 'rede@famiglio': true },
      extraKnownMarketplaces: { shop: {}, famiglio: MARKETPLACE },
      env: { A: '1' },
    });
  });

  it('changes nothing in a second run, also with other spaces', async () => {
    const text = `{"extraKnownMarketplaces":{"famiglio":{"source":{"source":"github","repo":"famiglio/rede"},"autoUpdate":true}},"enabledPlugins":{"rede@famiglio":true}}`;

    await writeSettings(text);

    const result = await addPlugin();

    expect(result.code).toBe(0);
    expect(result.stdout).toContain('already has the plugin of rede');
    expect(await readSettings()).toBe(text);
  });

  it('turns on a plugin that is off, and keeps the marketplace', async () => {
    const marketplace = { ...MARKETPLACE, autoUpdate: true };

    await writeSettings(
      JSON.stringify({
        extraKnownMarketplaces: { famiglio: marketplace },
        enabledPlugins: { 'rede@famiglio': false },
      }),
    );

    const result = await addPlugin();

    expect(result.code).toBe(0);
    expect(JSON.parse(await readSettings())).toEqual({
      extraKnownMarketplaces: { famiglio: marketplace },
      enabledPlugins: { 'rede@famiglio': true },
    });
  });

  it('keeps the line endings of Windows', async () => {
    await writeSettings('{\r\n  "model": "opus"\r\n}\r\n');
    await addPlugin();

    const text = await readSettings();

    expect(text.replaceAll('\r\n', '')).not.toContain('\n');
  });

  it.each([
    ['text that is not JSON', '{ // mine\n}', 'cannot read'],
    ['a list', '[]', 'not a JSON object'],
    ['wrong plugins', '{"enabledPlugins": []}', '"enabledPlugins" is not'],
    [
      'another marketplace with the same name',
      '{"extraKnownMarketplaces": {"famiglio": {"source": {"source": "github", "repo": "x/y"}}}}',
      'another marketplace',
    ],
  ])('exits with 1 and keeps %s', async (_name, text, message) => {
    await writeSettings(text);

    const result = await addPlugin();

    expect(result.code).toBe(1);
    expect(result.stderr).toContain(message);
    expect(await readSettings()).toBe(text);
  });

  it('installs it for the user with claude, and leaves the project', async () => {
    const result = await addPlugin(['--scope', 'user']);

    expect(result.code).toBe(0);
    expect(await calls()).toBe(
      'plugin install rede --marketplace famiglio/rede --scope user\n',
    );
    expect(existsSync(path.join(place.project, '.claude'))).toBe(false);
  });

  it('exits with 1 when claude fails, and shows its reason', async () => {
    await fakeClaude('echo "no network" >&2; exit 1');

    const result = await addPlugin(['--scope', 'user']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('no network');
  });

  it('asks in a terminal, and proposes the project', async () => {
    const first = await addPlugin([], ['']);
    const second = await addPlugin([], [DOWN]);

    expect(first.stderr).toContain('● project\n│  ○ user');
    expect(existsSync(settingsFile())).toBe(true);
    expect(second.code).toBe(0);
    expect(await calls()).toContain('--scope user');
  });

  it('names claude when it is missing', async () => {
    await rm(path.join(place.bin, 'claude'));

    const result = await addPlugin();

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('claude is missing');
    expect(existsSync(path.join(place.project, '.claude'))).toBe(false);
  });

  it.each([
    [['--scope', 'team'], '"team" is not a scope'],
    [['--force'], '--force does not work with "add plugin"'],
    [['rede'], '"rede" is too much'],
  ])('exits with 2 for %j', async (args, message) => {
    const result = await addPlugin(args);

    expect(result.code).toBe(2);
    expect(result.stderr).toContain(message);
  });
});
