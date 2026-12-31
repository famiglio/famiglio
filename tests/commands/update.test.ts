/**
 * @file Tests of `famiglio update`, with a local rede, and a fake `npx` and
 *   rites: nothing uses the network. Each test starts from a project where
 *   everything is up to date.
 */

import {
  appendFile,
  mkdir,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
const read = async (name: string): Promise<string> =>
  readFile(file(name), 'utf8');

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
 * Sets the skills of the project for the fake `npx`.
 * @param skills - What `skills check --json` answers.
 * @param updated - What `skills update --json` answers.
 */
async function answerSkills(
  skills: unknown,
  updated: unknown = [],
): Promise<void> {
  await writeFile(path.join(place.root, 'check.json'), JSON.stringify(skills));
  await writeFile(
    path.join(place.root, 'update.json'),
    JSON.stringify(updated),
  );
}

/**
 * Reads the calls of the fake programs that change something.
 * @param name - The log to read.
 * @returns The arguments, one call on each line.
 */
async function calls(name: 'npx' | 'rites'): Promise<string[]> {
  const text = await readFile(path.join(place.root, `${name}.log`), 'utf8');

  return text
    .split('\n')
    .filter(
      (line) =>
        line !== '' &&
        !/ check | version .* --json$| version \w+ --json$/.test(line),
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

const skill = (name: string, status: string, isModified = false): unknown => ({
  name,
  source: 'famiglio/rites',
  status,
  modified: isModified,
});

describe.skipIf(process.platform === 'win32')('update', () => {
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

    // The fake npx answers from two files, and records its arguments.
    await writeFile(path.join(place.root, 'npx.log'), '');
    await writeFile(
      path.join(bin, 'npx'),
      `#!${process.execPath}
const { appendFileSync, readFileSync } = require('node:fs');
const { EOL } = require('node:os');
const args = process.argv.slice(2);
appendFileSync('${place.root}/npx.log', args.join(' ') + EOL);
const answer = args.includes('check') ? 'check' : 'update';
console.log(readFileSync('${place.root}/' + answer + '.json', 'utf8'));
`,
      { mode: 0o755 },
    );
    await useFakeRede(place.root);
    await publishRede(place.root, place.env, '1.0.0');
    await runOrFail('git', ['init', '--quiet'], {
      cwd: place.project,
      env: place.env,
    });
    await famiglio('add', 'standards', 'secrets', 'git-commits');
    await write('docs/standards/secrets.local.md', 'ours\n');
    await write('skills-lock.json', '{}');
    await answerSkills([skill('rites-sync', 'up_to_date')]);

    // The fake rites says that a tool is old while its file says so.
    await write('package.json', {
      devDependencies: { '@famiglio/rites': '^0.10.0' },
    });
    await write('node_modules/@famiglio/rites/package.json', {
      bin: { rites: './index.js' },
    });
    await writeFile(path.join(place.root, 'rites.log'), '');
    await write('versions.json', { node: '26.0.0', pnpm: '12.0.0' });
    await write(
      'node_modules/@famiglio/rites/index.js',
      `const { appendFileSync, readFileSync, writeFileSync } = require('node:fs');
const { EOL } = require('node:os');
const args = process.argv.slice(2);
const latest = { node: '26.0.0', pnpm: '12.0.0' };
const current = JSON.parse(readFileSync('versions.json', 'utf8'));
const tool = args[2];
appendFileSync('${place.root}/rites.log', args.join(' ') + EOL);
if (args.includes('--fix')) {
  writeFileSync('versions.json', JSON.stringify({ ...current, [tool]: latest[tool] }));
} else {
  console.log(JSON.stringify({ current: { file: current[tool] }, latest: latest[tool] }));
  process.exitCode = current[tool] === latest[tool] ? 0 : 1;
}
`,
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('changes no file when everything is up to date', async () => {
    const before = await snapshot();
    const result = await famiglio('update');

    expect(result.code).toBe(0);
    expect(result.stdout).toContain('Already up to date: standards');
    expect(result.stdout).toContain('Already up to date: skills');
    expect(result.stdout).toContain('Already up to date: versions');
    expect(await snapshot()).toEqual(before);
    expect(await calls('npx')).toEqual([]);
    expect(await calls('rites')).toEqual([]);
  });

  describe('with old parts', () => {
    beforeEach(async () => {
      await publishRede(place.root, place.env, '1.1.0', { secrets: '# New\n' });
      await answerSkills(
        [
          skill('rites-sync', 'outdated'),
          skill('rites-release', 'up_to_date'),
          { name: 'other', source: 'somebody/else', status: 'outdated' },
        ],
        [skill('rites-sync', 'updated')],
      );
      await write('versions.json', { node: '24.0.0', pnpm: '12.0.0' });
    });

    it('updates only what is old, and keeps the local file', async () => {
      const result = await famiglio('update');

      expect(result.stderr).not.toContain('warning');
      expect(result.code).toBe(0);
      expect(result.stdout).toContain('Updated standards: secrets\n');
      expect(result.stdout).toContain('Updated skills: rites-sync\n');
      expect(result.stdout).toContain('Updated versions: node\n');
      expect(await read('docs/standards/secrets.md')).toBe('# New\n');
      expect(await read('docs/standards/secrets.local.md')).toBe('ours\n');
      expect(await read('AGENTS.md')).toContain('secrets.md), from rede 1.1.0');
      expect(await calls('npx')).toEqual([
        '--yes skills@1 update rites-sync --project --yes --json',
      ]);
      expect(await calls('rites')).toEqual(['sync version node --lts --fix']);
    });

    it('changes no file in a second run', async () => {
      await famiglio('update');
      await answerSkills([skill('rites-sync', 'up_to_date')]);

      const before = await snapshot();
      const result = await famiglio('update');

      expect(result.code).toBe(0);
      expect(result.stdout).not.toContain('Updated');
      expect(await snapshot()).toEqual(before);
    });

    it('writes nothing with --dry-run, and says what would change', async () => {
      const before = await snapshot();
      const result = await famiglio('update', '--dry-run');

      expect(result.code).toBe(0);
      expect(result.stdout).toContain('Would update standards: secrets\n');
      expect(result.stdout).toContain('Would update skills: rites-sync\n');
      expect(result.stdout).toContain('Would update versions: node\n');
      expect(await snapshot()).toEqual(before);
      expect(await calls('npx')).toEqual([]);
      expect(await calls('rites')).toEqual([]);
    });

    it('updates only the part that the person names', async () => {
      const result = await famiglio('update', 'versions');

      expect(result.code).toBe(0);
      expect(result.stdout).toContain('Updated versions: node\n');
      expect(result.stdout).not.toContain('standards');
      expect(await read('docs/standards/secrets.md')).not.toBe('# New\n');
    });

    it('goes on with the other parts when one fails', async () => {
      answerNpm(new Response('', { status: 503 }));

      const result = await famiglio('update');

      expect(result.code).toBe(1);
      expect(result.stderr).toContain('503');
      expect(result.stdout).toContain('Updated skills: rites-sync\n');
      expect(result.stdout).toContain('Updated versions: node\n');
    });

    it('exits with 1 when skills does not update one', async () => {
      await answerSkills(
        [skill('rites-sync', 'outdated')],
        [skill('rites-sync', 'error')],
      );

      const result = await famiglio('update', 'skills');

      expect(result.code).toBe(1);
      expect(result.stdout).not.toContain('Updated');
      expect(result.stderr).toContain('skills did not update it');
    });
  });

  describe('with files that somebody edited', () => {
    beforeEach(async () => {
      await appendFile(file('docs/standards/secrets.md'), 'mine\n');
      await answerSkills(
        [
          skill('rites-sync', 'modified', true),
          skill('rites-release', 'outdated', true),
        ],
        [skill('rites-release', 'updated')],
      );
    });

    it('keeps them, says so and exits with 1', async () => {
      const before = await snapshot();
      const result = await famiglio('update');

      expect(result.code).toBe(1);
      expect(result.stderr).toContain('standards, secrets: Somebody edited');
      expect(result.stderr).toContain('skills, rites-sync: Somebody edited');
      expect(result.stderr).toContain('skills, rites-release: Somebody edited');
      expect(await snapshot()).toEqual(before);
      expect(await calls('npx')).toEqual([]);
    });

    it('replaces them with --force, and keeps the local file', async () => {
      const result = await famiglio('update', '--force');

      expect(result.code).toBe(0);
      expect(await read('docs/standards/secrets.md')).not.toContain('mine');
      expect(await read('docs/standards/secrets.local.md')).toBe('ours\n');
      expect(await calls('npx')).toEqual([
        '--yes skills@1 update rites-release --project --yes --json',
        '--yes skills@1 add famiglio/rites --skill rites-sync --agent universal claude-code --yes',
      ]);
      expect(result.stdout).toContain(
        'Updated skills: rites-sync, rites-release\n',
      );
    });

    it('leaves a skill that does not exist any more, also with --force', async () => {
      await answerSkills([
        {
          name: 'rites-old',
          source: 'famiglio/rites',
          status: 'skipped',
          reason: 'Deleted upstream',
          modified: true,
        },
      ]);

      const result = await famiglio('update', 'skills', '--force');

      expect(result.code).toBe(1);
      expect(result.stderr).toContain('npx skills remove rites-old');
      expect(await calls('npx')).toEqual([]);
    });

    it('writes nothing with --dry-run and --force', async () => {
      const before = await snapshot();
      const result = await famiglio('update', '--dry-run', '--force');

      expect(result.code).toBe(0);
      expect(await snapshot()).toEqual(before);
      expect(await calls('npx')).toEqual([]);
    });
  });

  describe('with standards that famiglio did not write', () => {
    beforeEach(async () => {
      // AGENTS.md still says that they come from rede 1.0.0.
      await rm(file('.config'), { recursive: true });
      await publishRede(place.root, place.env, '1.1.0', { secrets: '# New\n' });
    });

    it('updates a copy that is only old, and records it', async () => {
      const result = await famiglio('update', 'standards');

      expect(result.code).toBe(0);
      expect(result.stdout).toContain('Updated standards: secrets\n');
      expect(await read('docs/standards/secrets.md')).toBe('# New\n');
      expect(await read('.config/famiglio/rede.json')).toContain('"secrets"');
    });

    it('keeps a copy that somebody edited', async () => {
      await appendFile(file('docs/standards/secrets.md'), 'mine\n');

      const before = await snapshot();
      const result = await famiglio('update', 'standards');

      expect(result.code).toBe(1);
      expect(result.stderr).toContain('Somebody edited this copy');
      expect(await snapshot()).toEqual(before);
    });

    it.each(['', ', from rede 9.9.9', ', from rede --upload-pack=x'])(
      'keeps a copy when AGENTS.md says %j',
      async (end) => {
        const agents = await read('AGENTS.md');

        await write('AGENTS.md', agents.split(', from rede 1.0.0').join(end));

        const before = await snapshot();
        const result = await famiglio('update', 'standards');

        expect(result.code).toBe(1);
        expect(result.stderr).toContain('it is old, or somebody edited it');
        expect(await snapshot()).toEqual(before);
      },
    );
  });

  it('leaves to a person a standard that lost its file', async () => {
    await rm(file('docs/standards/secrets.md'));

    const result = await famiglio('update', 'standards');

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('famiglio add standards secrets');
  });

  it('skips a part that the project does not have', async () => {
    await rm(file('skills-lock.json'));

    const result = await famiglio('update');

    expect(result.code).toBe(0);
    expect(result.stderr).toContain('the project has no skills');
  });

  describe('in a project without parts', () => {
    beforeEach(async () => {
      await rm(file('docs'), { recursive: true });
      await rm(file('.config'), { recursive: true });
      await rm(file('skills-lock.json'));
      await write('package.json', {});
    });

    it('says how to add them, and needs no npx', async () => {
      await rm(path.join(place.root, 'bin/npx'));

      const result = await famiglio('update');

      expect(result.code).toBe(1);
      expect(result.stderr).toContain(
        'The project has no standards, skills, config, versions.',
      );
      expect(result.stderr).toContain('famiglio add skills');
    });
  });

  it.each([
    [['update', 'nope'], '"nope" is not a part'],
    [['update', 'skills', 'versions'], 'update takes one part'],
  ])('exits with 2 for %j', async (args, message) => {
    const result = await famiglio(...args);

    expect(result.code).toBe(2);
    expect(result.stderr).toContain(message);
  });
});
