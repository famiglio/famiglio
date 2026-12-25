/**
 * @file Recognizes the repository of a Famiglio package.
 */

import { resolveInside } from '../files/resolve-inside.ts';
import { readJson } from '../json/read-json.ts';

/**
 * Says if the project is the package itself, and not one that uses it.
 * @param project - The folder of the project.
 * @param name - The name of the package, such as `@famiglio/rites`.
 * @returns True when `package.json` has this name.
 */
export async function isPackage(
  project: string,
  name: string,
): Promise<boolean> {
  const manifest = await readJson(resolveInside(project, 'package.json'));

  return manifest?.['name'] === name;
}
