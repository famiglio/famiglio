/**
 * @file Lists the files of a template.
 */

import { readdir } from 'node:fs/promises';
import path from 'node:path';

import { PLACES_FILE } from './places-file.ts';

/**
 * Lists the files in the folder of a template, without the one of its places.
 * @param root - The absolute path of the folder.
 * @returns The path of each source, by the path that it gets in a project.
 */
export async function listFiles(root: string): Promise<Map<string, string>> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const files = new Map<string, string>();

  for (const entry of entries) {
    if (!entry.isFile() || entry.name === PLACES_FILE) {
      continue;
    }

    const source = path.join(entry.parentPath, entry.name);

    // npm leaves .gitignore out of a package, so the template calls it
    // _gitignore.
    const file = path
      .relative(root, source)
      .replaceAll(path.sep, '/')
      .replace(/(^|\/)_gitignore$/, '$1.gitignore');

    files.set(file, source);
  }

  return files;
}
