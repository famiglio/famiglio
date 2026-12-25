/**
 * @file Looks for rites in the dependencies of a project.
 */

import { resolveInside } from '../files/resolve-inside.ts';
import { isRecord } from '../json/is-record.ts';
import { readJson } from '../json/read-json.ts';

/**
 * Says if `package.json` asks for rites. It can still be not installed.
 * @param project - The folder of the project.
 * @returns True when rites is one of the dependencies.
 */
export async function hasListedRites(project: string): Promise<boolean> {
  const manifest = await readJson(resolveInside(project, 'package.json'));

  return ['dependencies', 'devDependencies'].some((key) => {
    const packages = manifest?.[key];

    return isRecord(packages) && '@famiglio/rites' in packages;
  });
}
