/**
 * @file Reads a JSON object from a text that can be something else.
 */

import { isRecord } from './is-record.ts';

/**
 * Reads a JSON object.
 * @param text - The text to read.
 * @returns The object, or undefined when the text is something else.
 */
export function parseJson(text: string): Record<string, unknown> | undefined {
  try {
    const data: unknown = JSON.parse(text);

    return isRecord(data) ? data : undefined;
  } catch {
    return undefined;
  }
}
