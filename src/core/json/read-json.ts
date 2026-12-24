/**
 * @file Reads a JSON object from a file that can be missing.
 */

import { readText } from '../files/read-text.ts';
import { parseJson } from './parse-json.ts';

/**
 * Reads a file with a JSON object.
 * @param file - The absolute path of the file.
 * @returns The object, or undefined without one.
 */
export async function readJson(
  file: string,
): Promise<Record<string, unknown> | undefined> {
  const text = await readText(file);

  return text === undefined ? undefined : parseJson(text);
}
