/**
 * @file Writes a file that does not exist yet.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Writes a file that does not exist yet, and its folders.
 * @param file - The absolute path of the file.
 * @param text - The text to write.
 */
export async function writeNew(file: string, text: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });

  // `wx` fails when the file exists, so nothing is ever replaced.
  await writeFile(file, text, { flag: 'wx' });
}
