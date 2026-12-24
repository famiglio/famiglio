/**
 * @file Tests of `main` in the same process: the colors, the exit codes of
 *   the commands, and the errors that nobody expected.
 */

import { describe, expect, it } from 'vitest';

import type { Command } from '../src/core/args/command.ts';
import { Problem } from '../src/core/errors/problem.ts';
import { headerText } from '../src/core/output/header-text.ts';
import { main } from '../src/main.ts';
import { collector, input } from './helpers.ts';

/**
 * The start of an ANSI color code.
 */
const ESCAPE = `${String.fromCodePoint(27)}[`;

/**
 * Makes a command for the tests.
 * @param run - What the command does when it runs.
 * @returns A command named `spell`, with a boolean and a string option.
 */
function command(run: Command['run']): Command {
  return {
    name: 'spell',
    args: '<name>',
    summary: 'Cast a spell',
    options: {
      yes: { type: 'boolean', short: 'y' },
      owner: { type: 'string' },
    },
    optionHelp: { yes: 'Take every default', owner: 'The GitHub owner' },
    run,
  };
}

/**
 * Runs `main` with fake streams.
 * @param argv - The arguments after `famiglio`.
 * @param options - The commands, the environment and the terminal.
 * @param options.commands - The commands that famiglio knows.
 * @param options.env - The environment variables.
 * @param options.isTTY - True when stdout and stderr act as terminals.
 * @returns The exit code and what was printed.
 */
async function run(
  argv: string[],
  options: {
    commands?: Command[];
    env?: NodeJS.ProcessEnv;
    isTTY?: boolean;
  } = {},
): Promise<{ code: number; stdout: string; stderr: string }> {
  const stdout = collector(options.isTTY);
  const stderr = collector(options.isTTY);
  const code = await main(
    argv,
    {
      stdin: input(false, []),
      stdout,
      stderr,
      env: options.env ?? {},
      cwd: process.cwd(),
    },
    options.commands,
  );

  return { code, stdout: stdout.text, stderr: stderr.text };
}

describe('main', () => {
  it('gives the command its arguments and options, and returns its exit code', async () => {
    const seen: unknown[] = [];
    const spell = command(async ({ positionals, values }) => {
      seen.push(positionals, values);

      return 0;
    });

    const result = await run(['spell', 'luna', '--owner', 'famiglio', '-y'], {
      commands: [spell],
    });

    expect(result.code).toBe(0);
    expect(seen).toEqual([['luna'], { owner: 'famiglio', yes: true }]);
  });

  it('accepts the options before the command', async () => {
    const result = await run(['-h', 'spell'], {
      commands: [command(async () => 0)],
    });

    expect(result.code).toBe(0);
    expect(result.stdout).toContain('Usage: famiglio spell <name> [options]');
  });

  it('lists the options of a command in its help', async () => {
    const result = await run(['spell', '--help'], {
      commands: [command(async () => 0)],
    });

    expect(result.stdout).toContain(
      '  -y, --yes            Take every default\n',
    );
    expect(result.stdout).toContain(
      '      --owner <owner>  The GitHub owner\n',
    );
    expect(result.stdout).toContain('  -h, --help           Show this help\n');
  });

  it('shows an option that is on by default as --no-<name>, and turns it off', async () => {
    const seen: unknown[] = [];
    const spell: Command = {
      ...command(async ({ values }) => {
        seen.push(values);

        return 0;
      }),
      options: { smoke: { type: 'boolean', default: true } },
      optionHelp: { smoke: 'Make no smoke' },
    };

    const help = await run(['spell', '--help'], { commands: [spell] });

    await run(['spell'], { commands: [spell] });
    await run(['spell', '--no-smoke'], { commands: [spell] });

    expect(help.stdout).toContain('      --no-smoke  Make no smoke\n');
    expect(seen).toEqual([{ smoke: true }, { smoke: false }]);
  });

  it('exits with 2 when an option misses its value', async () => {
    const result = await run(['spell', '--owner'], {
      commands: [command(async () => 0)],
    });

    expect(result.code).toBe(2);
    expect(result.stderr).toContain(
      "Option '--owner <value>' argument missing",
    );
  });

  it('exits with 1 for a problem, with what failed, why and what to do', async () => {
    const spell = command(() => {
      throw new Problem({
        what: 'The cauldron is empty.',
        why: 'No water.',
        next: 'Add water.',
      });
    });

    const result = await run(['spell'], { commands: [spell] });

    expect(result.code).toBe(1);
    expect(result.stderr).toBe(
      'famiglio: The cauldron is empty.\n  Why: No water.\n  Next: Add water.\n',
    );
  });

  it('exits with 1 for an unexpected error, and asks to report it', async () => {
    const spell = command(() => {
      throw new TypeError('x is undefined');
    });

    const result = await run(['spell'], { commands: [spell] });

    expect(result.code).toBe(1);
    expect(result.stderr).toContain(
      'famiglio: an unexpected error stopped the command: x is undefined',
    );
    expect(result.stderr).toContain(
      'https://github.com/famiglio/famiglio/issues',
    );
  });

  describe('header', () => {
    const spell = command(async () => 0);

    it.each([[['--help']], [['spell']], [['spell', '--help']]])(
      'shows on stderr in a terminal, and never on stdout, for %j',
      async (argv) => {
        const result = await run(argv, {
          commands: [spell],
          isTTY: true,
          env: { NO_COLOR: '1' },
        });

        expect(result.stderr).toBe(`${headerText()}\n\n`);
        expect(result.stdout).not.toContain(headerText());
      },
    );

    it('does not show with --version', async () => {
      const result = await run(['--version'], { isTTY: true });

      expect(result.stderr).toBe('');
    });

    it('does not show without a terminal', async () => {
      const result = await run(['spell'], { commands: [spell] });

      expect(result.stderr).toBe('');
    });

    it('fits in 80 columns, without blanks at the end of a line', () => {
      const lines = headerText().split('\n');

      expect(lines).toHaveLength(10);

      for (const line of lines) {
        expect(line.length).toBeLessThanOrEqual(80);
        expect(line).not.toMatch(/[\s\u{2800}]$/u);
      }
    });
  });

  describe('colors', () => {
    const fail = command(() => {
      throw new Problem({ what: 'No.', why: 'Because.', next: 'Stop.' });
    });

    it('colors the errors in a terminal', async () => {
      const result = await run(['spell'], { commands: [fail], isTTY: true });

      expect(result.stderr).toContain(ESCAPE);
    });

    it('uses no colors with NO_COLOR, even in a terminal', async () => {
      const result = await run(['spell'], {
        commands: [fail],
        isTTY: true,
        env: { NO_COLOR: '1' },
      });

      expect(result.stderr).not.toContain(ESCAPE);
      expect(result.stderr).toContain(
        '\nfamiglio: No.\n  Why: Because.\n  Next: Stop.\n',
      );
    });

    it('uses no colors without a terminal', async () => {
      const result = await run(['spell'], { commands: [fail] });

      expect(result.stderr).not.toContain(ESCAPE);
    });

    it('uses colors without a terminal with FORCE_COLOR', async () => {
      const result = await run(['spell'], {
        commands: [fail],
        env: { FORCE_COLOR: '1', NO_COLOR: '1' },
      });

      expect(result.stderr).toContain(ESCAPE);
    });

    it('keeps the help plain', async () => {
      const result = await run(['--help'], { isTTY: true });

      expect(result.stdout).not.toContain(ESCAPE);
    });
  });
});
