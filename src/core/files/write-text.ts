/**
 * @file Writes a file, and its folders.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Writes a file, and its folders.
 * @param file - The absolute path of the file.
 * @param text - The text to write.
 */
export async function writeText(file: string, text: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, text);
}
