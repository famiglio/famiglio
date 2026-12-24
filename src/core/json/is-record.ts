/**
 * @file Checks that a value is an object with keys, before the code reads them.
 */

/**
 * Checks that a value is an object with keys.
 * @param value - The value to check.
 * @returns True for an object that is not a list.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
