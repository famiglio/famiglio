/**
 * @file Lists the copies of the standards that the project has.
 */

import { readdir } from 'node:fs/promises';

import { resolveInside } from '../files/resolve-inside.ts';
import { STANDARDS_FOLDER } from './standards-paths.ts';

/**
 * Lists the pages in the folder of the standards, without the changes of the
 * project.
 * @param project - The folder of the project.
 * @returns The names, without the extension.
 */
export async function listStandards(project: string): Promise<string[]> {
  try {
    const files = await readdir(resolveInside(project, STANDARDS_FOLDER));

    return files
      .filter((file) => /^[a-z0-9-]+\.md$/.test(file))
      .map((file) => file.slice(0, -'.md'.length));
  } catch (error) {
    // Errors of node:fs carry the code of the system call.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }

    throw error;
  }
}
