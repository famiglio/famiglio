/**
 * @file Says what is at a path, for a command that wants an empty folder.
 */

import { readdir, stat } from 'node:fs/promises';

/**
 * What is at a path, for a command that wants an empty folder.
 */
export type FolderState = 'missing' | 'empty' | 'has-files' | 'not-a-folder';

/**
 * Says what is at a path: nothing, an empty folder, a folder with files, or
 * something that is not a folder.
 * @param folder - The path to look at.
 * @returns What is there.
 */
export async function folderState(folder: string): Promise<FolderState> {
  try {
    const info = await stat(folder);

    if (!info.isDirectory()) {
      return 'not-a-folder';
    }
  } catch (error) {
    // Errors of node:fs carry the code of the system call.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return 'missing';
    }

    throw error;
  }

  // It is a folder: see if there is something in it.
  const entries = await readdir(folder);

  return entries.length === 0 ? 'empty' : 'has-files';
}
