/**
 * @file Finds the packages that the configurations need.
 */

import { Problem } from '../errors/problem.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { isRecord } from '../json/is-record.ts';
import { readJson } from '../json/read-json.ts';
import { type ConfigName, CONFIGS } from './configs.ts';

/**
 * Finds the packages that `package.json` does not have yet. The ones that it has
 * keep their version.
 * @param project - The folder of the project.
 * @param names - The configurations.
 * @returns The packages, as pnpm takes them.
 * @throws {Problem} When the project has no `package.json`.
 */
export async function missingPackages(
  project: string,
  names: readonly ConfigName[],
): Promise<string[]> {
  const manifest = await readJson(resolveInside(project, 'package.json'));

  if (manifest === undefined) {
    throw new Problem({
      what: `${project} has no package.json that famiglio can read.`,
      why: 'The configurations come from npm packages, and package.json lists them.',
      next: 'Run pnpm init in the project, or fix the file.',
    });
  }

  const known = new Set(
    [manifest['dependencies'], manifest['devDependencies']].flatMap((list) =>
      isRecord(list) ? Object.keys(list) : [],
    ),
  );
  const wanted = new Set<string>(
    names.flatMap((name) => [CONFIGS[name].package, ...CONFIGS[name].needs]),
  );

  // The name ends at the second "@": the first one can start a scope.
  return [...wanted].filter(
    (spec) => !known.has(spec.replace(/(.)@.*$/, '$1')),
  );
}
