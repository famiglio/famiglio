/**
 * @file Reads the command line: the command, its options and its arguments. A
 *   wrong command or option is a usage error, which exits with 2.
 */

import { UsageError } from '../errors/usage-error.ts';
import type { Command } from './command.ts';
import { commandHelp } from './command-help.ts';
import type { CommandInput } from './command-input.ts';
import { mainHelp } from './main-help.ts';
import { parseOrFail } from './parse-or-fail.ts';

/**
 * What the person asked for.
 */
export type Request =
  | { kind: 'help'; text: string }
  | { kind: 'version' }
  | { kind: 'run'; command: Command; input: CommandInput };

/**
 * Reads the command line.
 * @param argv - The arguments after `famiglio`.
 * @param commands - The commands that famiglio knows.
 * @returns What the person asked for.
 * @throws {UsageError} When the command or an option is wrong.
 */
export function parseCommandLine(
  argv: readonly string[],
  commands: readonly Command[],
): Request {
  const help = mainHelp(commands);

  // The command is the first argument that is not an option.
  const index = argv.findIndex((arg) => !arg.startsWith('-'));

  // Without a command, only --help and --version make sense.
  if (index === -1) {
    const { values } = parseOrFail(
      argv,
      {
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
      },
      help,
    );

    if (values['help'] === true) {
      return { kind: 'help', text: help };
    }

    if (values['version'] === true) {
      return { kind: 'version' };
    }

    throw new UsageError('a command is missing.', help);
  }

  // Find the command by its name.
  const name = argv[index] ?? '';
  const command = commands.find((c) => c.name === name);

  if (command === undefined) {
    throw new UsageError(`"${name}" is not a command.`, help);
  }

  // Read what is left with the options of this command.
  const usage = commandHelp(command);
  const { values, positionals } = parseOrFail(
    [...argv.slice(0, index), ...argv.slice(index + 1)],
    { ...command.options, help: { type: 'boolean', short: 'h' } },
    usage,
  );

  return values['help'] === true
    ? { kind: 'help', text: usage }
    : { kind: 'run', command, input: { positionals, values, usage } };
}
