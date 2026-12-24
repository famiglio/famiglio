/**
 * @file Safe paths. A path from the person, or from a downloaded file, never
 *   leads out of the project, and famiglio never writes in a folder that has
 *   files.
 */

import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

import { Problem } from './errors.ts';

/**
 * What is at a path, for a command that wants an empty folder.
 */
export type FolderState = 'missing' | 'empty' | 'has-files' | 'not-a-folder';

/**
 * Resolves a relative path inside a folder, and refuses one that leads out of
 * it, such as `../x` or an absolute path.
 * @param root - The folder that must hold the path.
 * @param relative - The path inside the folder.
 * @returns The absolute path.
 * @throws {Problem} When the path leads out of the folder.
 */
export function resolveInside(root: string, relative: string): string {
  const base = path.resolve(root);
  const target = path.resolve(base, relative);
  const fromBase = path.relative(base, target);

  if (
    fromBase === '..' ||
    relative.includes('\0') ||
    path.isAbsolute(relative) ||
    fromBase.startsWith(`..${path.sep}`) ||
    path.isAbsolute(fromBase)
  ) {
    throw new Problem({
      what: `The path "${relative}" leads out of ${base}.`,
      why: 'famiglio writes only inside the project.',
      next: 'Use a path inside the project.',
    });
  }

  return target;
}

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

  const entries = await readdir(folder);

  return entries.length === 0 ? 'empty' : 'has-files';
}
