/**
 * @file Reads the answer of `skills check --json`.
 */

import { isRecord } from '../json/is-record.ts';

/**
 * Reads the answer of `skills check --json`.
 * @param text - What it printed on stdout.
 * @returns The skills, or undefined when the text is something else.
 */
export function parseCheck(
  text: string,
): Record<string, unknown>[] | undefined {
  try {
    const data: unknown = JSON.parse(text);

    return Array.isArray(data) && data.every((skill) => isRecord(skill))
      ? data
      : undefined;
  } catch {
    return undefined;
  }
}
