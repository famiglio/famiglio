/**
 * @file Safe paths: a path from the person, or from a downloaded file, never
 *   leads out of the project.
 */

import path from 'node:path';

import { Problem } from '../errors/problem.ts';

/**
 * Resolves a relative path inside a folder, and refuses one that leads out of
 * it, such as `../x` or an absolute path.
 * @param root - The folder that must hold the path.
 * @param relative - The path inside the folder.
 * @returns The absolute path.
 * @throws {Problem} When the path leads out of the folder.
 */
export function resolveInside(root: string, relative: string): string {
  // Compute where the path really leads.
  const base = path.resolve(root);
  const target = path.resolve(base, relative);

  // A path that leads out starts with `..`, or is absolute on another disk.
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
