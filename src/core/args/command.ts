/**
 * @file The type of a command of famiglio.
 */

import type { ParseArgsOptionsConfig } from 'node:util';

import type { CommandContext } from './command-context.ts';
import type { CommandInput } from './command-input.ts';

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
