/**
 * @file `famiglio update versions`: the versions of Node.js and pnpm, with
 *   rites.
 */

import { checkVersions } from '../../core/doctor/check-versions.ts';
import { findRites } from '../../core/doctor/find-rites.ts';
import { hasListedRites } from '../../core/doctor/has-listed-rites.ts';
import { VERSION_TOOLS } from '../../core/doctor/version-tools.ts';
import { runOrFail } from '../../core/process/run-or-fail.ts';
import type { PartResult } from './part-result.ts';
import { splitFindings } from './split-findings.ts';
import type { UpdateRequest } from './update-request.ts';

/**
 * Updates the versions of the tools in the files of the project.
 * @param request - The project and the options.
 * @returns What it did, or undefined when the project does not use rites.
 */
export async function updateVersionsPart(
  request: UpdateRequest,
): Promise<PartResult | undefined> {
  const { project, env, isDryRun, shouldForce } = request;

  // 1. rites does the work, so a project without it has no such part.
  if (!(await hasListedRites(project))) {
    return undefined;
  }

  // 2. Ask rites which versions are old.
  const result = splitFindings(await checkVersions(project, env), shouldForce);
  const rites = await findRites(project);

  // When rites is not installed, the check already says so.
  if (isDryRun || typeof rites !== 'string') {
    return result;
  }

  // 3. Update them one at a time, because both can change package.json.
  for (const { tool, options } of VERSION_TOOLS) {
    if (result.changed.some(({ name }) => name === tool)) {
      await runOrFail(
        'node',
        [rites, 'sync', 'version', tool, ...options, '--fix'],
        { cwd: project, env },
      );
    }
  }

  return result;
}
