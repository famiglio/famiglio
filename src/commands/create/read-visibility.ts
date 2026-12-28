/**
 * @file Reads the option `--github`.
 */

import type { OptionValues } from '../../core/args/option-values.ts';
import { UsageError } from '../../core/errors/usage-error.ts';
import { VISIBILITIES, type Visibility } from './visibilities.ts';

/**
 * Reads who can see the repository on GitHub. An empty value is an error too:
 * the person asked for a repository, but did not say which kind.
 * @param values - The values of the options.
 * @param usage - The usage of the command, for the error.
 * @returns The visibility, or undefined without the option.
 * @throws {UsageError} When the value is not a visibility.
 */
export function readVisibility(
  values: OptionValues,
  usage: string,
): Visibility | undefined {
  const value = values['github'];

  if (value === undefined) {
    return undefined;
  }

  const visibility = VISIBILITIES.find((known) => known === value);

  if (visibility === undefined) {
    throw new UsageError(
      `"${String(value)}" is not a value of --github. Use one of: ${VISIBILITIES.join(', ')}.`,
      usage,
    );
  }

  return visibility;
}
