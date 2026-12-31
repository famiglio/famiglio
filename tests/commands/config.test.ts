/**
 * @file Tests of the configurations of spellbook in `add`, `doctor` and
 *   `update`, with a fake `pnpm` that installs packages without the network.
 */

import { existsSync } from 'node:fs';
import {
  mkdir,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';

import { beforeEach, describe, expect, it } from 'vitest';

import { checkConfigs } from '../../src/core/doctor/check-configs.ts';
import { findProgram } from '../../src/core/process/find-program.ts';
import { runOrFail } from '../../src/core/process/run-or-fail.ts';
import { main } from '../../src/main.ts';
import { collector, input, temporaryFolder } from '../helpers.ts';

const RECORD = '.config/famiglio/spellbook.json';
const ESLINT = 'node_modules/@famiglio/eslint-plugin';

/**
 * The folders and the environment of one test.
 */
const place = { bin: '', project: '', env: {} as NodeJS.ProcessEnv };

const file = (name: string): string => path.join(place.project, name);
const read = async (name: string): Promise<string> =>
  readFile(file(name), 'utf8');

/**
 * Writes a file in the project, with its folders.
 * @param name - The path of the file.
 * @param text - Its text.
 */
async function write(name: string, text: string): Promise<void> {
  await mkdir(path.dirname(file(name)), { recursive: true });
  await writeFile(file(name), text);
}

/**
 * Runs `famiglio` in the project.
 * @param args - The arguments.
 * @param answers - The lines of a person in a terminal, if there is one.
 * @returns The exit code and what was printed.
 */
async function famiglio(
  args: string[],
  answers?: string[],
): Promise<{ code: number; stdout: string; stderr: string }> {
  const isTTY = answers !== undefined;
  const stdout = collector(isTTY);
  const stderr = collector(isTTY);
  const code = await main(args, {
    stdin: input(isTTY, answers ?? []),
    stdout,
    stderr,
    env: { ...place.env, NO_COLOR: '1' },
    cwd: place.project,
  });

  return { code, stdout: stdout.text, stderr: stderr.text };
}

/**
 * Installs a package in the project, as pnpm would.
 * @param name - The name after `@famiglio/`.
 * @param version - Its version.
 * @param assets - The texts of its files.
 */
async function install(
  name: string,
  version: string,
  assets: Record<string, string>,
): Promise<void> {
  const folder = `node_modules/@famiglio/${name}`;

  await write(`${folder}/package.json`, JSON.stringify({ version }));

  for (const [asset, text] of Object.entries(assets)) {
    await write(`${folder}/assets/${asset}`, text);
  }
}

/**
 * Says in `package.json` which packages the project has.
 * @param names - The names of the packages.
 */
async function declare(...names: string[]): Promise<void> {
  const devDependencies = Object.fromEntries(
    names.map((name) => [name, '1.0.0']),
  );

  await write('package.json', JSON.stringify({ devDependencies }));
}

/**
 * Reads the arguments of each run of pnpm.
 * @returns One line for each run, or nothing when it never ran.
 */
async function pnpmCalls(): Promise<string> {
  const log = path.join(place.bin, 'pnpm.log');

  return existsSync(log) ? readFile(log, 'utf8') : '';
}

/**
 * Runs the check of `doctor`.
 * @returns What it found for each file.
 */
async function status(): Promise<string[]> {
  const findings = await checkConfigs(place.project);

  return findings.map((finding) => finding.status);
}

describe.skipIf(process.platform === 'win32')('the configurations', () => {
  beforeEach(async () => {
    const root = await temporaryFolder();
    const git = await findProgram('git', process.env['PATH'] ?? '');

    place.bin = path.join(root, 'bin');
    place.project = path.join(root, 'project');
    place.env = { PATH: place.bin, HOME: root, GIT_CONFIG_NOSYSTEM: '1' };
    await mkdir(place.bin);
    await mkdir(place.project);
    await symlink(git ?? '', path.join(place.bin, 'git'));
    await writeFile(
      path.join(place.bin, 'pnpm'),
      `#!/bin/sh\necho "$*" >> "${place.bin}/pnpm.log"\n`,
      { mode: 0o755 },
    );
    await runOrFail('git', ['init', '--quiet'], {
      cwd: place.project,
      env: place.env,
    });
    await declare(
      '@famiglio/eslint-plugin',
      'eslint',
      'prettier',
      'typescript',
    );
    await install('eslint-plugin', '7.0.0', { 'eslint.config.mjs': 'one\n' });
  });

  it('installs only the packages that are missing', async () => {
    await declare('eslint', 'typescript');

    const result = await famiglio(['add', 'config', 'eslint']);

    expect(result.code).toBe(0);
    expect(await pnpmCalls()).toBe(
      'add --save-dev --ignore-workspace-root-check @famiglio/eslint-plugin prettier\n',
    );
  });

  it('writes and records a new file, and changes nothing the second time', async () => {
    const first = await famiglio(['add', 'config', 'eslint']);
    const record = await read(RECORD);

    expect(first.code).toBe(0);
    expect(first.stdout).toContain('Added: eslint.config.mjs');
    expect(await read('eslint.config.mjs')).toBe('one\n');
    expect(JSON.parse(record)).toMatchObject({
      version: 1,
      files: { 'eslint.config.mjs': { version: '7.0.0' } },
    });

    const second = await famiglio(['add', 'config', 'eslint']);

    expect(second.code).toBe(0);
    expect(second.stdout).toContain('Already the same as spellbook');
    expect(await read(RECORD)).toBe(record);
    expect(await pnpmCalls()).toBe('');
  });

  it('shows the difference and keeps a file without a terminal', async () => {
    await write('eslint.config.mjs', 'mine\n');

    const result = await famiglio(['add', 'config', 'eslint']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('-mine\n+one\n');
    expect(result.stderr).toContain('stay as they are: eslint.config.mjs');
    expect(await read('eslint.config.mjs')).toBe('mine\n');
    // A file that stays belongs to the project, so doctor leaves it alone.
    expect(await readdir(place.project)).not.toContain('.config');
  });

  it('replaces a file with --force', async () => {
    await write('eslint.config.mjs', 'mine\n');

    const result = await famiglio(['add', 'config', 'eslint', '--force']);

    expect(result.code).toBe(0);
    expect(await read('eslint.config.mjs')).toBe('one\n');
  });

  it.each([
    ['y', 'one\n'],
    ['', 'mine\n'],
  ])('asks in a terminal, and with "%s" leaves %j', async (answer, text) => {
    await write('eslint.config.mjs', 'mine\n');

    const result = await famiglio(['add', 'config'], ['eslint', answer]);

    expect(result.code).toBe(0);
    expect(result.stderr).toContain('5. eslint: eslint.config.mjs');
    expect(await read('eslint.config.mjs')).toBe(text);
  });

  it('never replaces the words of the project, and does not record them', async () => {
    const words = '.config/cspell/project-words.txt';

    await declare('@famiglio/cspell-config', 'cspell');
    await install('cspell-config', '7.0.0', {
      '.config/cspell.yaml': 'words\n',
      [words]: '',
    });
    await write(words, 'famiglio\n');

    const result = await famiglio(['add', 'config', 'cspell', '--force']);

    expect(result.code).toBe(0);
    expect(await read(words)).toBe('famiglio\n');
    expect(await read(RECORD)).not.toContain(words);
  });

  it('writes the file of the tests only when the project has tests', async () => {
    await declare('@famiglio/typescript-config', 'typescript', '@types/node');
    await install('typescript-config', '7.0.0', {
      'tsconfig.json': '{}\n',
      'tests/tsconfig.json': '{}\n',
    });
    await famiglio(['add', 'config', 'typescript']);

    expect(await readdir(place.project)).not.toContain('tests');

    await mkdir(file('tests'));
    await famiglio(['add', 'config', 'typescript']);

    expect(await read('tests/tsconfig.json')).toBe('{}\n');
  });

  it('warns about another file for the same tool', async () => {
    await write('eslint.config.js', 'old\n');

    const result = await famiglio(['add', 'config', 'eslint']);

    expect(result.stderr).toContain('read only one: eslint.config.js.');
  });

  it('writes nothing when one of the packages is not installed', async () => {
    await declare(
      '@famiglio/eslint-plugin',
      '@famiglio/prettier-config',
      'eslint',
      'prettier',
      'typescript',
    );

    const result = await famiglio(['add', 'config', 'eslint', 'prettier']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('prettier-config is not installed');
    expect(await readdir(place.project)).not.toContain('eslint.config.mjs');
  });

  it.each([
    [['add', 'config'], 2, 'the names are missing'],
    [['add', 'config', 'moon'], 2, '"moon" is not a configuration'],
    [['add', 'config', 'git', '--for', 'node'], 2, '--for does not work'],
  ])('refuses %j', async (args, code, message) => {
    const result = await famiglio(args);

    expect(result.code).toBe(code);
    expect(result.stderr).toContain(message);
  });

  it('needs a package.json', async () => {
    await rm(file('package.json'));

    const result = await famiglio(['add', 'config', 'eslint']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('has no package.json');
  });

  describe('after add config', () => {
    beforeEach(async () => {
      await famiglio(['add', 'config', 'eslint']);
    });

    it('finds nothing to fix', async () => {
      expect(await status()).toEqual(['ok']);

      const result = await famiglio(['update', 'config']);

      expect(result.code).toBe(0);
      expect(result.stdout).toContain('Already up to date: config');
    });

    it('puts back a missing file', async () => {
      await rm(file('eslint.config.mjs'));

      expect(await status()).toEqual(['missing']);

      const dry = await famiglio(['update', 'config', '--dry-run']);

      expect(dry.stdout).toContain('Would update config: eslint.config.mjs');
      expect(await status()).toEqual(['missing']);

      const result = await famiglio(['update', 'config']);

      expect(result.code).toBe(0);
      expect(await status()).toEqual(['ok']);
    });

    it('updates a file after its package has a new one', async () => {
      await install('eslint-plugin', '7.1.0', { 'eslint.config.mjs': 'two\n' });

      expect(await status()).toEqual(['old']);

      const result = await famiglio(['update', 'config']);

      expect(result.code).toBe(0);
      expect(await read('eslint.config.mjs')).toBe('two\n');
      expect(await read(RECORD)).toContain('7.1.0');
      expect(await status()).toEqual(['ok']);
    });

    it('keeps an edited file, and replaces it with --force', async () => {
      await write('eslint.config.mjs', 'mine\n');

      expect(await status()).toEqual(['edited']);

      const kept = await famiglio(['update', 'config']);

      expect(kept.code).toBe(1);
      expect(await read('eslint.config.mjs')).toBe('mine\n');

      const forced = await famiglio(['update', 'config', '--force']);

      expect(forced.code).toBe(0);
      expect(await status()).toEqual(['ok']);
    });

    it('says when the package does not have the file any more', async () => {
      await rm(file(`${ESLINT}/assets/eslint.config.mjs`));

      expect(await status()).toEqual(['removed']);
    });

    it('fails when the package is not installed', async () => {
      await rm(file(ESLINT), { recursive: true });

      await expect(checkConfigs(place.project)).rejects.toThrow(
        'is not installed',
      );
    });
  });
});
