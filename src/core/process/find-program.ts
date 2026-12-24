/**
 * @file Finds a program in the folders of `PATH`.
 */

import { constants } from 'node:fs';
import { access } from 'node:fs/promises';
import path from 'node:path';

/**
 * Finds a program in the folders of `PATH`.
 * @param name - The name of the program, such as `git`.
 * @param searchPath - The value of `PATH`.
 * @param platform - The operating system, to add the extensions of Windows.
 * @returns The full path of the program, or undefined when it is missing.
 */
export async function findProgram(
  name: string,
  searchPath: string,
  platform: NodeJS.Platform = process.platform,
): Promise<string | undefined> {
  // On Windows, a program has an extension that the person does not type.
  const extensions = platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : [''];

  // Look in the folders in their order, as a shell does.
  for (const folder of searchPath.split(path.delimiter)) {
    if (folder === '') {
      continue;
    }

    for (const extension of extensions) {
      const file = path.join(folder, name + extension);

      try {
        await access(
          file,
          platform === 'win32' ? constants.F_OK : constants.X_OK,
        );

        return file;
      } catch {
        // Not in this folder: try the next one.
      }
    }
  }

  return undefined;
}
