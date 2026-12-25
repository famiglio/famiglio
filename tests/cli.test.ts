/**
 * @file Tests of the `famiglio` command as a real process: the exit codes, and
 *   what goes to stdout and to stderr.
 */

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url));
const manifest = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { version: string };

/**
 * What a run gives back.
 */
interface Result {
  /**
   * The exit code.
   */
  status: number | null;
  /**
   * The results.
   */
  stdout: string;
  /**
   * The progress and the errors.
   */
  stderr: string;
}

/**
 * Runs `famiglio` without a terminal and without colors.
 * @param args - The arguments after `famiglio`.
 * @returns The exit code and the output.
 */
function famiglio(...args: string[]): Result {
  return famiglioIn(process.cwd(), ...args);
}

/**
 * Runs `famiglio` in another folder.
 * @param cwd - The folder.
 * @param args - The arguments after `famiglio`.
 * @returns The exit code and the output.
 */
function famiglioIn(cwd: string, ...args: string[]): Result {
  const env: NodeJS.ProcessEnv = { ...process.env, NO_COLOR: '1' };

  delete env['FORCE_COLOR'];

  return spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: 'utf8',
    env,
  });
}

describe('famiglio', () => {
  it('prints the help on stdout, and exits with 0', () => {
    const result = famiglio('--help');

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Usage: famiglio <command> [options]');
    expect(result.stdout).toContain('create <folder>');
    expect(result.stderr).toBe('');
  });

  it('prints the version of the package, and exits with 0', () => {
    const result = famiglio('--version');

    expect(result.status).toBe(0);
    expect(result.stdout).toBe(`${manifest.version}\n`);
  });

  it('prints the help of a command', () => {
    const result = famiglio('doctor', '--help');

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Usage: famiglio doctor [options]');
  });

  it('exits with 2, and prints the usage on stderr, for an unknown command', () => {
    const result = famiglio('nope');

    expect(result.status).toBe(2);
    expect(result.stdout).toBe('');
    expect(result.stderr).toMatch(
      /^famiglio: "nope" is not a command\.\n\nUsage:/,
    );
  });

  it('exits with 2 without a command', () => {
    const result = famiglio();

    expect(result.status).toBe(2);
    expect(result.stderr).toContain('famiglio: a command is missing.');
  });

  it('exits with 2 for an unknown option of a command', () => {
    const result = famiglio('create', '--nope');

    expect(result.status).toBe(2);
    expect(result.stderr).toContain("Unknown option '--nope'");
    expect(result.stderr).toContain(
      'Usage: famiglio create <folder> [options]',
    );
  });

  it('exits with 1, and says why and what to do, for a problem', () => {
    // The folder of the system is in no Git repository.
    const result = famiglioIn(tmpdir(), 'doctor');

    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toMatch(
      /^famiglio: .+\n {2}Why: .+\n {2}Next: .+\n$/,
    );
  });
});
