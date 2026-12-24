/**
 * @file Reads the options with `parseArgs` of `node:util`.
 */

import { parseArgs, type ParseArgsOptionsConfig } from 'node:util';

import { UsageError } from '../errors/usage-error.ts';
import type { OptionValues } from './option-values.ts';

/**
 * Runs `parseArgs`, and turns its errors into usage errors.
 * @param args - The arguments to read.
 * @param options - The options that are allowed.
 * @param usage - The usage to print after an error.
 * @returns The values and the positional arguments.
 * @throws {UsageError} When an option is unknown or has a wrong value.
 */
export function parseOrFail(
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
