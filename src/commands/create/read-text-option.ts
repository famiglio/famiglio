/**
 * @file Reads an option that is a text.
 */

import type { OptionValues } from '../../core/args/option-values.ts';

/**
 * Reads the text of an option.
 * @param values - The values of the options.
 * @param name - Which one, without the dashes, such as `owner`.
 * @returns The text, or undefined when the option is missing or empty.
 */
export function readTextOption(
  values: OptionValues,
  name: string,
): string | undefined {
  const value = values[name];

  return typeof value === 'string' && value.trim() ? value : undefined;
}
