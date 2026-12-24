/**
 * @file Tests of the `famiglio` command as a real process: the exit codes, and
 *   what goes to stdout and to stderr.
 */

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url));
const manifest = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { version: string };

/**
 * Runs `famiglio` without a terminal and without colors.
 * @param args - The arguments after `famiglio`.
 * @returns The exit code and the output.
 */
function famiglio(...args: string[]): {
  status: number | null;
  stdout: string;
  stderr: string;
} {
  const env: NodeJS.ProcessEnv = { ...process.env, NO_COLOR: '1' };

  delete env['FORCE_COLOR'];

  return spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env });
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

  it('exits with 1, and says why and what to do, for a command that is not ready', () => {
    const result = famiglio('create', 'my-project');

    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toBe(
      'famiglio: famiglio create is not ready yet.\n' +
        '  Why: It comes in a later step of the plan.\n' +
        '  Next: Follow the plan at https://github.com/famiglio/famiglio/issues/21.\n',
    );
  });
});
