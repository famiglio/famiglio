/**
 * @file Reads a file that can be missing.
 */

import { readFile } from 'node:fs/promises';

/**
 * Reads a file that can be missing.
 * @param file - The absolute path of the file.
 * @returns Its text, or undefined when there is no file.
 */
export async function readText(file: string): Promise<string | undefined> {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    // Errors of node:fs carry the code of the system call.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined;
    }

    throw error;
  }
}
