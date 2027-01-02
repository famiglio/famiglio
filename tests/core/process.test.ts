/**
 * @file Tests of the programs that famiglio starts, with fake programs in a
 *   temporary folder instead of the real ones.
 */

import { writeFileSync } from 'node:fs';
import { chmod, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { Problem } from '../../src/core/errors/problem.ts';
import { checkPrograms } from '../../src/core/process/check-programs.ts';
import { findProgram } from '../../src/core/process/find-program.ts';
import { run } from '../../src/core/process/run.ts';
import { runOrFail } from '../../src/core/process/run-or-fail.ts';
import { watchLines } from '../../src/core/process/watch-lines.ts';
import { temporaryFolder } from '../helpers.ts';

/**
 * Writes a fake `git`, which is a shell script.
 * @param folder - The folder to put it in, which the test puts in PATH.
 * @param body - The shell commands that it runs.
 * @returns The path of the fake `git`.
 */
async function fakeGit(folder: string, body: string): Promise<string> {
  const file = path.join(folder, 'git');

  await writeFile(file, `#!/bin/sh\n${body}\n`);
  await chmod(file, 0o755);

  return file;
}

describe.skipIf(process.platform === 'win32')('programs', () => {
  it('finds a program in PATH', async () => {
    const folder = await temporaryFolder();
    const git = await fakeGit(folder, 'exit 0');

    await expect(
      findProgram('git', `/nowhere${path.delimiter}${folder}`),
    ).resolves.toBe(git);
  });

  it('skips a file that cannot run', async () => {
    const folder = await temporaryFolder();

    await writeFile(path.join(folder, 'git'), 'not a program');

    await expect(findProgram('git', folder)).resolves.toBeUndefined();
  });

  it('names each missing program, why it is needed and where to get it', async () => {
    const folder = await temporaryFolder();

    await fakeGit(folder, 'exit 0');

    const check = checkPrograms(
      [
        { program: 'git', why: 'to make the first commit' },
        { program: 'pnpm', why: 'to install the dependencies' },
        { program: 'gh', why: 'to create the repository on GitHub' },
      ],
      folder,
    );

    await expect(check).rejects.toThrow(Problem);
    await expect(check).rejects.toMatchObject({
      message: 'pnpm, gh are missing.',
      why: 'famiglio needs pnpm to install the dependencies. famiglio needs gh to create the repository on GitHub.',
      next: 'Install pnpm from https://pnpm.io/installation, and gh from https://cli.github.com, then run the command again.',
    });
  });

  it('passes when every program exists', async () => {
    const folder = await temporaryFolder();

    await fakeGit(folder, 'exit 0');

    await expect(
      checkPrograms(
        [{ program: 'git', why: 'to make the first commit' }],
        folder,
      ),
    ).resolves.toBeUndefined();
  });

  it('gives each argument to the program as it is, without a shell', async () => {
    const folder = await temporaryFolder();
    const marker = path.join(folder, 'hacked');

    await fakeGit(
      folder,
      'for a in "$@"; do echo "[$a]"; done; echo oops >&2; exit 3',
    );

    const result = await run(
      'git',
      ['two words', `; touch ${marker}`, '$(id)'],
      {
        env: { PATH: folder },
      },
    );

    expect(result).toEqual({
      code: 3,
      stdout: `[two words]\n[; touch ${marker}]\n[$(id)]\n`,
      stderr: 'oops\n',
    });
  });

  it('gives each line while the program runs, and still keeps all the output', async () => {
    const folder = await temporaryFolder();
    const marker = path.join(folder, 'seen');
    const lines: string[] = [];

    // It ends only after the test got the first line.
    await fakeGit(
      folder,
      String.raw`echo one; while [ ! -e "${marker}" ]; do :; done; printf 'two\n\n10%%\r20%%\nend'; echo oops >&2`,
    );

    const result = await run('git', [], {
      env: { PATH: folder },
      onLine(line) {
        lines.push(line);
        writeFileSync(marker, '');
      },
    });

    expect(lines[0]).toBe('one');
    expect(lines).toHaveLength(5);
    expect(lines).toEqual(
      expect.arrayContaining(['one', 'two', '10%', '20%', 'oops']),
    );
    expect(result).toEqual({
      code: 0,
      stdout: 'one\ntwo\n\n10%\r20%\nend',
      stderr: 'oops\n',
    });
  });

  it('runs the program in the folder that it gets', async () => {
    const folder = await temporaryFolder();

    await fakeGit(folder, 'pwd');

    await expect(
      runOrFail('git', [], { cwd: folder, env: { PATH: folder } }),
    ).resolves.toBe(`${folder}\n`);
  });

  it('fails with what the program printed, when it exits with an error', async () => {
    const folder = await temporaryFolder();

    await fakeGit(folder, 'echo "fatal: not a git repository" >&2; exit 128');

    await expect(
      runOrFail('git', ['status'], { env: { PATH: folder } }),
    ).rejects.toMatchObject({
      message: 'git status failed with exit code 128.',
      why: 'fatal: not a git repository',
    });
  });

  it('fails with a problem when the program cannot start', async () => {
    const folder = await temporaryFolder();

    await expect(
      run('git', [], { env: { PATH: folder } }),
    ).rejects.toMatchObject({
      message: 'git could not start.',
      next: 'Check that git is installed: https://git-scm.com/downloads.',
    });
  });
});

describe('watchLines', () => {
  it('joins a line that comes in two pieces, and waits for its end', () => {
    const lines: string[] = [];
    const watch = watchLines((line) => {
      lines.push(line);
    });

    watch('on');
    watch('e\r');
    watch('\n  \ntwo');
    expect(lines).toEqual(['one']);
    watch('\n');
    expect(lines).toEqual(['one', 'two']);
  });
});
