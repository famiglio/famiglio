/**
 * @file Reads the command line: the command, its options and its arguments,
 *   with `parseArgs` of `node:util`. A wrong command or option is a usage
 *   error, which exits with 2.
 */

import type { Readable } from 'node:stream';
import { parseArgs, type ParseArgsOptionsConfig } from 'node:util';

import { UsageError } from './errors.ts';
import type { Output, TextStream } from './output.ts';
import type { Settings } from './settings.ts';

/**
 * The values of the options of one command, by name.
 */
export type OptionValues = Record<
  string,
  string | boolean | (string | boolean)[] | undefined
>;

/**
 * A command of `famiglio`, such as `create`.
 */
export interface Command {
  /**
   * The name, as the person types it.
   */
  name: string;
  /**
   * The arguments, for the help, such as `<folder>`.
   */
  args: string;
  /**
   * What the command does, in one line.
   */
  summary: string;
  /**
   * The options, as `parseArgs` takes them, without `--help`.
   */
  options: ParseArgsOptionsConfig;
  /**
   * The help of each option, by name.
   */
  optionHelp: Record<string, string>;
  /**
   * What else the help must say, after the options.
   */
  note?: string;
  /**
   * Runs the command.
   */
  run(input: CommandInput, context: CommandContext): Promise<number>;
}

/**
 * What a command gets from the process that runs it.
 */
export interface CommandContext {
  /**
   * The folder that the person runs the command in.
   */
  cwd: string;
  /**
   * The environment variables, for the programs that the command starts.
   */
  env: NodeJS.ProcessEnv;
  /**
   * The settings of this run.
   */
  settings: Readonly<Settings>;
  /**
   * Prints the results, the progress and the warnings.
   */
  output: Output;
  /**
   * The input of the answers.
   */
  stdin: Readable;
  /**
   * The output of the questions.
   */
  stderr: TextStream;
}

/**
 * What a command gets from the command line.
 */
export interface CommandInput {
  /**
   * The arguments after the command.
   */
  positionals: string[];
  /**
   * The values of the options.
   */
  values: OptionValues;
  /**
   * The usage of the command, for its usage errors.
   */
  usage: string;
}

/**
 * What the person asked for.
 */
export type Request =
  | { kind: 'help'; text: string }
  | { kind: 'version' }
  | { kind: 'run'; command: Command; input: CommandInput };

/**
 * Writes the help of `famiglio`.
 * @param commands - The commands to list, in their order.
 * @returns The help, which ends with a new line.
 */
export function mainHelp(commands: readonly Command[]): string {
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

/**
 * Writes the help of one command.
 * @param command - The command to explain, with its options.
 * @returns The help, which ends with a new line.
 */
export function commandHelp(command: Command): string {
  const entries = Object.entries(command.options).map(([name, option]) => {
    const short = option.short ? `-${option.short}, ` : ' '.repeat(4);
    const value = option.type === 'string' ? ` <${name}>` : '';

    // `parseArgs` reads `--no-<name>` as "turn it off", so an option that is on
    // by default has only that use.
    const flag = option.default === true ? `no-${name}` : name;

    return [
      `${short}--${flag}${value}`,
      command.optionHelp[name] ?? '',
    ] as const;
  });

  entries.push(['-h, --help', 'Show this help']);

  const width = Math.max(...entries.map(([flag]) => flag.length));

  return [
    `Usage: famiglio ${command.name} ${command.args} [options]`.replace(
      '  ',
      ' ',
    ),
    '',
    `${command.summary}.`,
    '',
    'Options:',
    ...entries.map(([flag, help]) => `  ${flag.padEnd(width)}  ${help}`),
    ...(command.note === undefined ? [] : ['', command.note]),
    '',
  ].join('\n');
}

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
  const index = argv.findIndex((arg) => !arg.startsWith('-'));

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

  const name = argv[index] ?? '';
  const command = commands.find((c) => c.name === name);

  if (command === undefined) {
    throw new UsageError(`"${name}" is not a command.`, help);
  }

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

/**
 * Runs `parseArgs`, and turns its errors into usage errors.
 * @param args - The arguments to read.
 * @param options - The options that are allowed.
 * @param usage - The usage to print after an error.
 * @returns The values and the positional arguments.
 * @throws {UsageError} When an option is unknown or has a wrong value.
 */
function parseOrFail(
  args: readonly string[],
  options: ParseArgsOptionsConfig,
  usage: string,
): { values: OptionValues; positionals: string[] } {
  try {
    const parsed = parseArgs({
      args: [...args],
      options,
      allowPositionals: true,
      allowNegative: true,
      strict: true,
    });

    return { values: parsed.values, positionals: parsed.positionals };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    throw new UsageError(message, usage);
  }
}
