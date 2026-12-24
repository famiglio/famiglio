/**
 * @file Tests of `famiglio add skills`, with a fake `npx` that records its
 *   arguments and its environment: nothing uses the network.
 */

import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { beforeEach, describe, expect, it } from 'vitest';

import { findProgram } from '../../src/core/process/find-program.ts';
import { runOrFail } from '../../src/core/process/run-or-fail.ts';
import { main } from '../../src/main.ts';
import { collector, input, temporaryFolder } from '../helpers.ts';

/**
 * The folders and the environment of one test.
 */
const place = { bin: '', project: '', env: {} as NodeJS.ProcessEnv };

/**
 * Runs `famiglio add skills` in a folder inside the project.
 * @param args - The arguments after `skills`.
 * @param answers - The lines of a person in a terminal, if there is one.
 * @returns The exit code and what was printed.
 */
async function addSkills(
  args: string[],
  answers?: string[],
): Promise<{ code: number; stdout: string; stderr: string }> {
  const isTTY = answers !== undefined;
  const stdout = collector(isTTY);
  const stderr = collector(isTTY);
  const code = await main(['add', 'skills', ...args], {
    stdin: input(isTTY, answers ?? []),
    stdout,
    stderr,
    env: { ...place.env, NO_COLOR: '1' },
    cwd: path.join(place.project, 'src'),
  });

  return { code, stdout: stdout.text, stderr: stderr.text };
}

const logFile = (): string => path.join(place.bin, 'npx.log');
const calls = async (): Promise<string[]> => {
  const text = await readFile(logFile(), 'utf8');

  return text.trimEnd().split('\n');
};

const installs = async (): Promise<string[]> => {
  const all = await calls();

  return all.filter((call) => call.includes(' add '));
};

/**
 * Writes a fake `npx`, which records its folder, telemetry and arguments.
 * @param end - What it does after that, as shell code.
 */
async function fakeNpx(end = ''): Promise<void> {
  await writeFile(
    path.join(place.bin, 'npx'),
    `#!/bin/sh\necho "$PWD|$DISABLE_TELEMETRY|$*" >> "${logFile()}"\n${end}\n`,
    { mode: 0o755 },
  );
}

describe.skipIf(process.platform === 'win32')('add skills', () => {
  beforeEach(async () => {
    const root = await temporaryFolder();

    place.bin = path.join(root, 'bin');
    place.project = path.join(root, 'project');
    place.env = { PATH: place.bin, HOME: root, GIT_CONFIG_NOSYSTEM: '1' };
    await mkdir(place.bin);
    await mkdir(path.join(place.project, 'src'), { recursive: true });

    // Only git comes from the computer, never the real npx.
    const git = await findProgram('git', process.env['PATH'] ?? '');

    await symlink(git ?? '', path.join(place.bin, 'git'));
    await fakeNpx();
    await runOrFail('git', ['init', '--quiet'], {
      cwd: place.project,
      env: place.env,
    });
  });

  it('runs skills once for each tool, in the main folder, with no question', async () => {
    const result = await addSkills(['spellbook', 'rites', 'rites']);
    const end = '--skill * --agent universal claude-code --yes';

    expect(result.code).toBe(0);
    expect(result.stdout).toContain('has the skills of rites, spellbook');
    expect(await calls()).toEqual([
      `${place.project}||--yes skills@1 add famiglio/rites ${end}`,
      `${place.project}||--yes skills@1 add famiglio/spellbook ${end}`,
    ]);
  });

  it('passes on the choice about the telemetry', async () => {
    place.env['DISABLE_TELEMETRY'] = '1';
    await addSkills(['rites']);

    expect(await calls()).toEqual([expect.stringContaining('|1|')]);
  });

  it('asks in a terminal, and takes numbers and names', async () => {
    const result = await addSkills([], ['2, rites']);

    expect(result.code).toBe(0);
    expect(result.stderr).toContain('  2. cantrips\n');
    expect(result.stdout).toContain('has the skills of rites, cantrips');
  });

  describe('with a skill that somebody edited', () => {
    const answer = JSON.stringify([
      { name: 'rites-sync', source: 'famiglio/rites', modified: true },
      { name: 'rites-release', source: 'famiglio/rites' },
      { name: 'other', source: 'someone/else', modified: true },
    ]);

    beforeEach(async () => {
      await writeFile(path.join(place.project, 'skills-lock.json'), '{}');
      // The real one also exits with 1 when it finds a change.
      await fakeNpx(`if [ "$3" = check ]; then echo '${answer}'; exit 1; fi`);
    });

    it('keeps it without a terminal, updates the others, and exits with 1', async () => {
      const result = await addSkills(['rites', 'cantrips']);
      const [rites, cantrips] = await installs();

      expect(result.code).toBe(1);
      expect(result.stderr).toContain('stay as they are: rites-sync.');
      expect(result.stderr).toContain('--force');
      expect(rites).toContain('--skill * --exclude rites-sync --agent');
      expect(cantrips).not.toContain('--exclude');
    });

    it.each([
      ['y', 0, false],
      ['', 0, true],
      ['n', 0, true],
    ])('asks in a terminal: %j', async (reply, code, isKept) => {
      const result = await addSkills(['rites'], [reply]);
      const [rites] = await installs();

      expect(result.stderr).toContain('edited these skills: rites-sync.');
      expect(result.code).toBe(code);
      expect(rites?.includes('--exclude rites-sync')).toBe(isKept);
      expect(result.stderr.includes('stay as they are')).toBe(isKept);
    });

    it('replaces it with --force, without a question', async () => {
      const result = await addSkills(['rites', '--force']);

      expect(result.code).toBe(0);
      expect(await calls()).toHaveLength(1);
      expect(await calls()).not.toEqual([expect.stringContaining('exclude')]);
    });

    it('changes nothing when the check gives no answer', async () => {
      await fakeNpx('echo "no network" >&2; exit 1');

      const result = await addSkills(['rites']);

      expect(result.code).toBe(1);
      expect(result.stderr).toContain('no network');
      expect(await installs()).toEqual([]);
    });
  });

  it('stops when skills fails, and shows its reason', async () => {
    await fakeNpx('echo "no such repository" >&2; exit 1');

    const result = await addSkills(['rites', 'cantrips']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('no such repository');
    expect(await calls()).toHaveLength(1);
  });

  it('names npx when it is missing', async () => {
    await rm(path.join(place.bin, 'npx'));

    const result = await addSkills(['rites']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('npx is missing');
  });

  it('says in the help how to turn the telemetry off', async () => {
    const result = await addSkills(['--help']);

    expect(result.stdout).toContain('DISABLE_TELEMETRY=1 or DO_NOT_TRACK=1');
  });

  it.each([
    [[], 'the names are missing'],
    [['nope'], 'there are no skills of "nope"'],
    [['4'], 'there are no skills of "4"'],
    [['rites', '--scope', 'user'], '--scope does not work with "add skills"'],
  ])('exits with 2 for %j', async (args, message) => {
    const result = await addSkills(args);

    expect(result.code).toBe(2);
    expect(result.stderr).toContain(message);
    expect(existsSync(logFile())).toBe(false);
  });
});
