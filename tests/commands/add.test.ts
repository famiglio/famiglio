/**
 * @file Tests of `famiglio add standards`, with a local Git repository in
 *   place of rede: nothing uses the network.
 */

import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { runOrFail } from '../../src/core/process/run-or-fail.ts';
import { main } from '../../src/main.ts';
import { collector, input, temporaryFolder } from '../helpers.ts';
import { answerNpm, defaultText, publishRede, useFakeRede } from '../rede.ts';

/**
 * The folders and the environment of one test.
 */
const place = { root: '', project: '', env: {} as NodeJS.ProcessEnv };

/**
 * Runs `famiglio add` in the project.
 * @param args - The arguments after `add`.
 * @param options - The folder, and the lines of a person in a terminal.
 * @param options.cwd - The folder to run it in.
 * @param options.answers - The lines of the person, if there is one.
 * @returns The exit code and what was printed.
 */
async function add(
  args: string[],
  options: { cwd?: string; answers?: string[] } = {},
): Promise<{ code: number; stdout: string; stderr: string }> {
  const isTTY = options.answers !== undefined;
  const stdout = collector(isTTY);
  const stderr = collector(isTTY);
  const code = await main(['add', ...args], {
    stdin: input(isTTY, options.answers ?? []),
    stdout,
    stderr,
    env: { ...place.env, NO_COLOR: '1' },
    cwd: options.cwd ?? place.project,
  });

  return { code, stdout: stdout.text, stderr: stderr.text };
}

const file = (name: string): string => path.join(place.project, name);
const read = async (name: string): Promise<string> =>
  readFile(file(name), 'utf8');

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
    .filter((entry) => entry.isFile() && !entry.parentPath.includes('.git'))
    .map((entry) => path.join(entry.parentPath, entry.name));
  const texts = await Promise.all(
    files.map(async (name) => [name, await readFile(name, 'utf8')] as const),
  );

  return Object.fromEntries(texts);
}

beforeEach(async () => {
  place.root = await temporaryFolder();
  place.project = path.join(place.root, 'project');
  place.env = {
    PATH: process.env['PATH'],
    HOME: place.root,
    GIT_CONFIG_NOSYSTEM: '1',
  };
  await mkdir(place.project);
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
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('add standards', () => {
  it('copies the standards, lists them and records them', async () => {
    const result = await add(['standards', 'secrets', 'git-commits']);
    const record = JSON.parse(await read('.config/famiglio/rede.json')) as {
      version: number;
      standards: Record<string, { version: string; sha256: string }>;
    };

    expect(result.stderr).not.toContain('famiglio:');
    expect(result.code).toBe(0);
    expect(result.stdout).toContain('Added from rede 1.0.0');
    expect(await read('docs/standards/secrets.md')).toBe(
      defaultText('secrets'),
    );
    expect(await readdir(file('docs/standards'))).toHaveLength(2);
    expect(await read('AGENTS.md')).toContain(
      '- [The secrets](docs/standards/secrets.md), from rede 1.0.0\n',
    );
    expect(record.version).toBe(1);
    expect(record.standards['secrets']?.version).toBe('1.0.0');
    expect(record.standards['secrets']?.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('names the standards that the copies link to and the project lacks', async () => {
    const first = await add(['standards', 'git-commits']);
    const second = await add(['standards', 'git-commits', 'testing']);

    expect(first.stderr).toContain('famiglio add standards testing');
    expect(second.stderr).not.toContain('they link to standards');
  });

  it('adds the standards of a kind of project, with the ones for all', async () => {
    const result = await add(['standards', '--for', 'node']);

    expect(result.code).toBe(0);
    expect(await readdir(file('docs/standards'))).toEqual([
      'git-commits.md',
      'secrets.md',
      'testing.md',
    ]);
  });

  it('asks in a terminal, and takes numbers and names', async () => {
    const result = await add(['standards'], { answers: ['1, python'] });

    expect(result.code).toBe(0);
    expect(result.stderr).toContain('   1. The git-commits (git-commits)');
    expect(await readdir(file('docs/standards'))).toEqual([
      'git-commits.md',
      'python.md',
    ]);
  });

  it('writes in the main folder of the project from a folder inside it', async () => {
    await mkdir(file('src'));

    const result = await add(['standards', 'secrets'], { cwd: file('src') });

    expect(result.code).toBe(0);
    expect(await readdir(file('src'))).toEqual([]);
    expect(await readdir(file('docs/standards'))).toEqual(['secrets.md']);
  });

  it('changes no file in a second run', async () => {
    await add(['standards', '--for', 'all']);

    const before = await snapshot();
    const result = await add(['standards', '--for', 'all']);

    expect(result.code).toBe(0);
    expect(result.stdout).toContain('Already the same as rede 1.0.0');
    expect(Object.keys(before)).toHaveLength(4);
    expect(await snapshot()).toEqual(before);
  });

  it('updates an old copy that nobody edited, also with CRLF', async () => {
    await add(['standards', 'secrets', 'git-commits']);
    await writeFile(
      file('docs/standards/secrets.md'),
      defaultText('secrets').replaceAll('\n', '\r\n'),
    );
    await publishRede(place.root, place.env, '1.1.0', { secrets: '# New\n' });

    const result = await add(['standards', 'secrets']);
    const agents = await read('AGENTS.md');

    expect(result.code).toBe(0);
    expect(result.stdout).toContain('Updated to rede 1.1.0: secrets');
    expect(await read('docs/standards/secrets.md')).toBe('# New\n');
    expect(agents).toContain('secrets.md), from rede 1.1.0\n');
    expect(agents).toContain('git-commits.md), from rede 1.0.0\n');
  });

  describe('with a file that somebody edited', () => {
    beforeEach(async () => {
      await add(['standards', 'secrets']);
      await writeFile(file('docs/standards/secrets.md'), 'mine\n');
      await writeFile(file('docs/standards/secrets.local.md'), 'local\n');
    });

    it('keeps it, adds the others, and exits with 1', async () => {
      const result = await add(['standards', 'secrets', 'python']);

      expect(result.code).toBe(1);
      expect(result.stderr).toContain('stay as they are: secrets.');
      expect(result.stderr).toContain('--force');
      expect(await read('docs/standards/secrets.md')).toBe('mine\n');
      expect(await read('docs/standards/python.md')).toBe(
        defaultText('python'),
      );
    });

    it('replaces it with --force, and never touches the local file', async () => {
      const result = await add(['standards', 'secrets', '--force']);

      expect(result.code).toBe(0);
      expect(await read('docs/standards/secrets.md')).toBe(
        defaultText('secrets'),
      );
      expect(await read('docs/standards/secrets.local.md')).toBe('local\n');
    });
  });

  it('keeps a file that is not in the record', async () => {
    await mkdir(file('docs/standards'), { recursive: true });
    await writeFile(file('docs/standards/secrets.md'), 'older\n');

    const result = await add(['standards', 'secrets']);

    expect(result.code).toBe(1);
    expect(await read('docs/standards/secrets.md')).toBe('older\n');
    expect(Object.keys(await snapshot())).toHaveLength(1);
  });

  it('stops at a record that it cannot read, and changes nothing', async () => {
    await mkdir(file('.config/famiglio'), { recursive: true });
    await writeFile(file('.config/famiglio/rede.json'), '{"version": 2}');

    const result = await add(['standards', 'secrets']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('cannot read .config/famiglio/rede.json');
    expect(Object.keys(await snapshot())).toHaveLength(1);
  });

  it.each([
    [[], 'a part is missing'],
    [['nope'], '"nope" is not a part'],
    [['standards'], 'the standards are missing'],
    [['standards', 'nope'], '"nope" is not a standard'],
    [['standards', '../x'], '"../x" is not a standard'],
    [['standards', '--scope', 'user'], '--scope does not work'],
    [['standards', '--for', 'nope'], '"nope" is not a kind of project'],
  ])('exits with 2 for %j', async (args, message) => {
    const result = await add(args);

    expect(result.code).toBe(2);
    expect(result.stderr).toContain(message);
    expect(await snapshot()).toEqual({});
  });

  it('exits with 1 outside a Git repository', async () => {
    await rm(file('.git'), { recursive: true });

    const result = await add(['standards', 'secrets']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('is not in a Git repository');
  });

  it.each([
    ['an error', new Response('', { status: 503 }), 'the status 503'],
    ['a wrong version', Response.json({ version: '--x' }), 'no valid version'],
    ['no tag', Response.json({ version: '9.9.9' }), 'git clone'],
  ])('writes nothing when npm gives %s', async (_name, response, message) => {
    answerNpm(response);

    const result = await add(['standards', 'secrets']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain(message);
    expect(await snapshot()).toEqual({});
  });

  it('tries again when the connection to npm fails once', async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('fetch failed'));

    const result = await add(['standards', 'secrets']);

    expect(result.code).toBe(0);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('says why the request to npm failed', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('fetch failed', {
          cause: new Error('getaddrinfo ENOTFOUND registry.npmjs.org'),
        });
      }),
    );

    const result = await add(['standards', 'secrets']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('fetch failed: getaddrinfo ENOTFOUND');
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('writes nothing when a text does not match its hash', async () => {
    const rede = path.join(place.root, 'rede');
    const options = { cwd: rede, env: place.env };

    await writeFile(path.join(rede, 'standards/python.md'), 'changed\n');
    await runOrFail('git', ['commit', '-qam', 'broken'], options);
    await runOrFail('git', ['tag', 'v1.0.1'], options);
    answerNpm(Response.json({ version: '1.0.1' }));

    const result = await add(['standards', 'secrets']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('python does not match its hash');
    expect(await snapshot()).toEqual({});
  });
});
