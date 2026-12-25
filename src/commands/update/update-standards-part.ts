/**
 * @file `famiglio update standards`: the standards of rede. It never touches the
 *   `*.local.md` files.
 */

import { compareStandards } from '../../core/doctor/compare-standards.ts';
import { checkPrograms } from '../../core/process/check-programs.ts';
import { downloadRede } from '../../core/rede/download-rede.ts';
import { addStandards } from '../../core/standards/add-standards.ts';
import { standardNames } from '../../core/standards/standard-names.ts';
import type { PartResult } from './part-result.ts';
import { splitFindings } from './split-findings.ts';
import type { UpdateRequest } from './update-request.ts';

/**
 * Updates the standards that the project has.
 * @param request - The project and the options.
 * @returns What it did, or undefined when the project has no standards.
 */
export async function updateStandardsPart(
  request: UpdateRequest,
): Promise<PartResult | undefined> {
  const { project, env, searchPath, isDryRun, shouldForce } = request;

  // 1. Find the standards of the project.
  const names = await standardNames(project);

  if (names.length === 0) {
    return undefined;
  }

  // 2. Compare them with the latest ones.
  await checkPrograms(
    [{ program: 'git', why: 'to get the latest standards' }],
    searchPath,
  );

  const rede = await downloadRede(env);
  const findings = await compareStandards(project, names, rede, env);

  // The folder can have only pages of the project itself.
  if (findings.length === 0) {
    return undefined;
  }

  const { changed, left } = splitFindings(findings, shouldForce);

  // 3. A standard that rede removed also counts as old, but has no new text: a
  // person decides what to do with it.
  const newest = rede.standards.filter((standard) =>
    changed.some(({ name }) => name === standard.name),
  );
  const isInRede = ({ name }: (typeof changed)[number]): boolean =>
    newest.some((standard) => standard.name === name);

  // 4. Write the new ones. The check above already left out the edited ones, and
  // the record does not know a copy that famiglio did not write: so force.
  if (!isDryRun && newest.length > 0) {
    await addStandards(project, rede, newest, true);
  }

  return {
    changed: changed.filter((finding) => isInRede(finding)),
    left: [...left, ...changed.filter((finding) => !isInRede(finding))],
  };
}
