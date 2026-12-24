/**
 * @file Writes the help of famiglio.
 */

import type { Command } from './command.ts';

/**
 * Writes the help of `famiglio`.
 * @param commands - The commands to list, in their order.
 * @returns The help, which ends with a new line.
 */
export function mainHelp(commands: readonly Command[]): string {
  // The longest name decides where the column of the summaries starts.
  const width = Math.max(...commands.map((c) => `${c.name} ${c.args}`.length));
  const lines = commands.map(
    (c) => `  ${`${c.name} ${c.args}`.padEnd(width)}  ${c.summary}`,
  );

  return [
    'Usage: famiglio <command> [options]',
    '',
    'Create a repository that is ready to work in, and keep it up to date.',
    '',
    'Commands:',
    ...lines,
    '',
    'Options:',
    '  -h, --help     Show this help',
    '  -v, --version  Show the version',
    '',
    'Run "famiglio <command> --help" for the options of a command.',
    '',
  ].join('\n');
}
