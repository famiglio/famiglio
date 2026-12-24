/**
 * @file Refuses an option that belongs to another part of `add`.
 */

import type { CommandInput } from '../../core/args/command-input.ts';
import { UsageError } from '../../core/errors/usage-error.ts';

/**
 * Refuses the options that are only for another part, so that a mistake does
 * not pass in silence.
 * @param part - The part that the person asked for.
 * @param options - The names of the options that it does not have.
 * @param input - The options that the person gave.
 * @throws {UsageError} When one of them is there.
 */
export function refuseOptions(
  part: string,
  options: readonly string[],
  input: CommandInput,
): void {
  for (const option of options) {
    if (input.values[option] !== undefined) {
      throw new UsageError(
        `--${option} does not work with "add ${part}"`,
        input.usage,
      );
    }
  }
}
