/**
 * @file Tests of `famiglio doctor`, with a local rede, and a fake `npx` and
 *   rites: nothing uses the network. Each test starts from a project where all
 *   is well.
 */

import {
  mkdir,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Finding } from '../../src/core/doctor/finding.ts';
import { findProgram } from '../../src/core/process/find-program.ts';
import { runOrFail } from '../../src/core/process/run-or-fail.ts';
import { main } from '../../src/main.ts';
import { collector, input, temporaryFolder } from '../helpers.ts';
import { answerNpm, publishRede, useFakeRede } from '../rede.ts';

/**
 * The folders and the environment of one test.
 */
const place = { root: '', project: '', env: {} as NodeJS.ProcessEnv };

const file = (name: string): string => path.join(place.project, name);

/**
 * Writes a file of the project, and its folders.
 * @param name - The path of the file, inside the project.
 * @param content - A text, or data to write as JSON.
 */
async function write(name: string, content: unknown): Promise<void> {
  await mkdir(path.dirname(file(name)), { recursive: true });
  await writeFile(
    file(name),
    typeof content === 'string' ? content : JSON.stringify(content),
  );
}

/**
 * Runs a command of famiglio in the project.
 * @param args - The arguments.
 * @returns The exit code and what was printed.
 */
async function famiglio(
  ...args: string[]
): Promise<{ code: number; stdout: string; stderr: string }> {
  const stdout = collector(false);
  const stderr = collector(false);
  const code = await main(args, {
    stdin: input(false),
    stdout,
    stderr,
    env: { ...place.env, NO_COLOR: '1' },
    cwd: place.project,
  });

  return { code, stdout: stdout.text, stderr: stderr.text };
}

/**
 * Runs `famiglio doctor --json`, and keeps only the problems.
 * @returns The exit code, and the findings that are not `ok`.
 */
async function problems(): Promise<{ code: number; found: Finding[] }> {
  const result = await famiglio('doctor', '--json');
  const { findings } = JSON.parse(result.stdout) as { findings: Finding[] };

  return {
    code: result.code,
    found: findings.filter((finding) => finding.status !== 'ok'),
  };
}

/**
 * Sets what the fake `skills check` says about the skills.
 * @param skills - The skills, as `skills check --json` gives them.
 */
async function answerSkills(skills: unknown): Promise<void> {
  await writeFile(
    path.join(place.root, 'bin/npx'),
    `#!/bin/sh\necho '${JSON.stringify(skills)}'\nexit 1\n`,
    { mode: 0o755 },
  );
}

/**
 * Writes a fake rites, which gives the same answer for every tool.
 * @param code - Its exit code.
 * @param answer - What it prints.
 */
async function answerRites(code: number, answer: unknown): Promise<void> {
  await write('node_modules/@famiglio/rites/package.json', {
    bin: { rites: './index.js' },
  });
  await write(
    'node_modules/@famiglio/rites/index.js',
    `console.log(${JSON.stringify(JSON.stringify(answer))}); process.exitCode = ${code};`,
  );
}

/**
 * Reads every file of the project, to see if a command changed one.
 * @returns The texts, by path.
 */
async function snapshot(): Promise<Record<string, string>> {
  const entries = await readdir(place.project, {
    recursive: true,
    withFileTypes: true,
  });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));
  const texts = await Promise.all(
    files.map(async (name) => [name, await readFile(name, 'utf8')] as const),
  );

  return Object.fromEntries(texts);
}

const plugin = (isOn: boolean): unknown => ({
  enabledPlugins: { 'rede@famiglio': isOn },
});
const SKILL = { name: 'rites-sync', source: 'famiglio/rites' };

describe.skipIf(process.platform === 'win32')('doctor', () => {
  beforeEach(async () => {
    place.root = await temporaryFolder();
    place.project = path.join(place.root, 'project');

    const bin = path.join(place.root, 'bin');
    const git = await findProgram('git', process.env['PATH'] ?? '');

    await mkdir(place.project);
    await mkdir(bin);
    await symlink(git ?? '', path.join(bin, 'git'));
    await symlink(process.execPath, path.join(bin, 'node'));
    place.env = { PATH: bin, HOME: place.root, GIT_CONFIG_NOSYSTEM: '1' };
    await writeFile(
      path.join(place.root, '.gitconfig'),
      '[user]\n\tname = Luna\n\temail = luna@example.com\n',
    );
    await useFakeRede(place.root);
    await publishRede(place.root, place.env, '1.0.0');
    await runOrFail('git', ['init', '--quiet'], {
      cwd: place.project,
      env: place.env,
    });
    await famiglio('add', 'standards', 'secrets', 'git-commits');
    await write('skills-lock.json', '{}');
    await answerSkills([{ ...SKILL, status: 'up_to_date' }]);
    await write('.claude/settings.json', {
      enabledPlugins: { 'rede@famiglio': true },
    });
    await write('package.json', {
      devDependencies: { '@famiglio/rites': '^0.10.0' },
    });
    await answerRites(0, { latest: '26.0.0', status: 'ok' });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('exits with 0 for a clean project, and changes nothing', async () => {
    const before = await snapshot();
    const result = await famiglio('doctor');

    expect(result.code).toBe(0);
    expect(result.stdout).toBe(
      [
        'Standards of rede',
        '  ok: 2 up to date',
        'Agent skills',
        '  ok: It is the latest of famiglio/rites.',
        'Configurations of spellbook',
        '  ok: There are no files of famiglio add config to check.',
        'Claude Code plugin',
        '  ok: Claude Code has the plugin of rede in this project.',
        'Node.js and pnpm',
        '  ok: 2 up to date',
        '',
        'No problems.',
        '',
      ].join('\n'),
    );
    expect(await snapshot()).toEqual(before);
  });

  it('gives JSON with a version, and only JSON on stdout', async () => {
    const result = await famiglio('doctor', '--json');

    expect(JSON.parse(result.stdout)).toEqual({
      version: 1,
      ok: true,
      findings: [
        ...['git-commits', 'secrets'].map((name) => ({
          part: 'standards',
          name,
          status: 'ok',
          message: 'It is the one of rede 1.0.0.',
          fix: null,
        })),
        {
          part: 'skills',
          name: 'rites-sync',
          status: 'ok',
          message: 'It is the latest of famiglio/rites.',
          fix: null,
        },
        {
          part: 'config',
          name: null,
          status: 'ok',
          message: 'There are no files of famiglio add config to check.',
          fix: null,
        },
        {
          part: 'plugin',
          name: 'rede',
          status: 'ok',
          message: 'Claude Code has the plugin of rede in this project.',
          fix: null,
        },
        ...['node', 'pnpm'].map((name) => ({
          part: 'versions',
          name,
          status: 'ok',
          message: '26.0.0 is the latest.',
          fix: null,
        })),
      ],
    });
  });

  it('shows each problem with its fix, and changes nothing', async () => {
    await rm(file('docs/standards/secrets.md'));

    const before = await snapshot();
    const result = await famiglio('doctor');

    expect(result.code).toBe(1);
    expect(result.stdout).toContain(
      '  ok: 1 up to date\n  missing: secrets. docs/standards/secrets.md is missing.\n    Fix: famiglio add standards secrets\n',
    );
    expect(result.stdout).toContain('\n1 problem.\n');
    expect(await snapshot()).toEqual(before);
  });

  it('finds a standard that is old, and one that somebody edited', async () => {
    await publishRede(place.root, place.env, '1.1.0', { secrets: '# New\n' });
    await write('docs/standards/git-commits.md', 'mine\n');
    await write('docs/standards/git-commits.local.md', 'ours\n');
    await write('docs/standards/our-own-page.md', 'ours\n');

    const { code, found } = await problems();

    expect(code).toBe(1);
    expect(found).toMatchObject([
      { name: 'git-commits', status: 'edited' },
      {
        name: 'secrets',
        status: 'old',
        message: 'It comes from rede 1.0.0, and the latest is 1.1.0.',
        fix: 'famiglio update standards',
      },
    ]);
  });

  it('finds a project without any part', async () => {
    await rm(file('docs'), { recursive: true });
    await rm(file('.config'), { recursive: true });
    await rm(file('skills-lock.json'));
    await rm(file('.claude'), { recursive: true });
    await rm(file('package.json'));

    const { code, found } = await problems();

    expect(code).toBe(1);
    expect(found.map(({ part, status, fix }) => [part, status, fix])).toEqual([
      ['standards', 'missing', 'famiglio add standards --for all'],
      ['skills', 'missing', 'famiglio add skills rites cantrips spellbook'],
      ['plugin', 'missing', 'famiglio add plugin'],
      ['versions', 'missing', 'pnpm add -D @famiglio/rites'],
    ]);
  });

  it.each([
    [{ status: 'outdated' }, 'old', 'famiglio add skills rites'],
    [{ status: 'missing' }, 'missing', 'npx skills install'],
    [{ status: 'modified', modified: true }, 'edited', '--force'],
    [{ status: 'outdated', modified: true }, 'edited', '--force'],
    [{ status: 'failed', error: 'offline' }, 'unknown', 'npx skills check'],
    [{ status: 'skipped', reason: 'private' }, 'unknown', 'npx skills check'],
    [
      { status: 'skipped', reason: 'Deleted upstream' },
      'removed',
      'npx skills remove rites-sync',
    ],
    [
      { status: 'outdated', name: 'x', source: 'a/b' },
      'old',
      'npx skills update x',
    ],
  ])('finds a skill that is %j', async (answer, status, fix) => {
    await answerSkills([{ ...SKILL, ...answer }]);

    const { code, found } = await problems();

    expect(code).toBe(1);
    expect(found).toMatchObject([{ part: 'skills', status }]);
    expect(found[0]?.fix).toContain(fix);
  });

  it('warns about the changes in a skill that does not exist any more', async () => {
    await answerSkills([
      {
        ...SKILL,
        status: 'skipped',
        reason: 'Deleted upstream',
        modified: true,
      },
    ]);

    const { found } = await problems();

    expect(found).toMatchObject([{ status: 'removed' }]);
    expect(found[0]?.message).toContain('Somebody edited it');
  });

  it('does not ask rede for copies of its own standards', async () => {
    await rm(file('docs'), { recursive: true });
    await rm(file('.config'), { recursive: true });
    await write('package.json', {
      name: '@famiglio/rede',
      devDependencies: { '@famiglio/rites': '^0.10.0' },
    });

    expect(await problems()).toEqual({ code: 0, found: [] });
  });

  it('uses the script of rites in its own repository', async () => {
    await rm(file('node_modules'), { recursive: true });
    await write('package.json', {
      name: '@famiglio/rites',
      bin: { rites: './dist/index.js' },
    });

    const { found } = await problems();

    expect(found).toMatchObject([
      { name: 'rites', status: 'missing', fix: 'pnpm build' },
    ]);

    await write(
      'dist/index.js',
      'console.log(JSON.stringify({ latest: "26.0.0" }));',
    );
    expect(await problems()).toEqual({ code: 0, found: [] });
  });

  it('finds the plugin of the person, and one that is off', async () => {
    await write('../.claude/settings.json', plugin(true));
    await write('.claude/settings.json', {});
    expect(await problems()).toEqual({ code: 0, found: [] });

    // The settings of the project win.
    await write('.claude/settings.json', plugin(false));

    const { found } = await problems();

    expect(found).toMatchObject([{ part: 'plugin', status: 'off' }]);
  });

  it('finds old versions of Node.js and pnpm', async () => {
    await answerRites(1, {
      current: { '.nvmrc': '24.0.0', 'engines.node': null },
      latest: '26.0.0',
      status: 'outdated',
    });

    const { code, found } = await problems();

    expect(code).toBe(1);
    expect(found).toMatchObject([
      {
        name: 'node',
        status: 'old',
        message:
          'The latest is 26.0.0: .nvmrc has 24.0.0, engines.node has no version.',
        fix: 'famiglio update versions',
      },
      { name: 'pnpm', fix: 'famiglio update versions' },
    ]);
  });

  it('says when rites is not installed, or cannot check', async () => {
    await answerRites(3, {});

    const failed = await problems();

    expect(failed.found.map(({ status }) => status)).toEqual([
      'unknown',
      'unknown',
    ]);

    await rm(file('node_modules'), { recursive: true });

    const missing = await problems();

    expect(missing.found).toMatchObject([
      { name: 'rites', status: 'missing', fix: 'pnpm install' },
    ]);
  });

  it('gives the other results when a check cannot run', async () => {
    answerNpm(new Response('', { status: 503 }));

    const { code, found } = await problems();

    expect(code).toBe(1);
    expect(found).toMatchObject([
      { part: 'standards', name: null, status: 'unknown' },
    ]);
    expect(found[0]?.message).toContain('503');
  });

  it('exits with 2 for an argument', async () => {
    const result = await famiglio('doctor', 'standards');

    expect(result.code).toBe(2);
  });
});
