/**
 * @file Checks that the new project does not replace files that exist.
 */

import { Problem } from '../../core/errors/problem.ts';
import { folderState } from '../../core/files/folder-state.ts';

/**
 * Checks that the project can go in the folder: it is new, or empty.
 * @param target - The absolute path of the folder.
 * @throws {Problem} When something is there already.
 */
export async function checkTarget(target: string): Promise<void> {
  const state = await folderState(target);

  if (state === 'has-files' || state === 'not-a-folder') {
    throw new Problem({
      what: `${target} ${state === 'has-files' ? 'has files in it' : 'is not a folder'}.`,
      why: 'famiglio creates a project only in a new or empty folder, so that it never replaces your files.',
      next: 'Choose another folder.',
    });
  }
}
