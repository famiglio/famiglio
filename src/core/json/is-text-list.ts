/**
 * @file Checks that a value is a list of texts.
 */

/**
 * Checks that a value is a list of texts.
 * @param value - The value to check.
 * @returns True for a list with only texts.
 */
export function isTextList(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === 'string')
  );
}
