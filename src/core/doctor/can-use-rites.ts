/**
 * @file Says if a project can use rites.
 */

import { resolveInside } from '../files/resolve-inside.ts';
import { isRecord } from '../json/is-record.ts';
import { readJson } from '../json/read-json.ts';
import { isPackage } from './is-package.ts';

/**
 * Says if `package.json` asks for rites, or is the one of rites. It can still
 * be not installed, or not built.
 * @param project - The folder of the project.
 * @returns True when rites is one of the dependencies, or the project itself.
 */
export async function canUseRites(project: string): Promise<boolean> {
  // The repository of rites has its own script, and cannot depend on itself.
  if (await isPackage(project, '@famiglio/rites')) {
    return true;
  }

  const manifest = await readJson(resolveInside(project, 'package.json'));

  return ['dependencies', 'devDependencies'].some((key) => {
    const packages = manifest?.[key];

    return isRecord(packages) && '@famiglio/rites' in packages;
  });
}
