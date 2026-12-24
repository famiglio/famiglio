/**
 * @file Writes a file only when its text changes.
 */

import { writeText } from './write-text.ts';

/**
 * Writes a file only when its text changes.
 * @param file - The absolute path of the file.
 * @param current - The text that it has now, if any.
 * @param text - The text to write.
 */
export async function writeIfChanged(
  file: string,
  current: string | undefined,
  text: string,
): Promise<void> {
  if (current !== text) {
    await writeText(file, text);
  }
}
