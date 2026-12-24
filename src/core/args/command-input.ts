/**
 * @file What a command gets from the command line.
 */

import type { OptionValues } from './option-values.ts';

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
