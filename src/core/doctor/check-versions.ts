/**
 * @file The check of the versions of Node.js and pnpm.
 */

import { checkVersion } from './check-version.ts';
import { findRites } from './find-rites.ts';
import type { Finding } from './finding.ts';
import { VERSION_TOOLS } from './version-tools.ts';

/**
 * Asks rites if Node.js and pnpm are at their latest version.
 * @param project - The folder of the project.
 * @param env - The environment, for rites.
 * @returns A finding for each tool, or one when rites is missing.
 */
export async function checkVersions(
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Finding[]> {
  // rites does the work, so the project must have it.
  const rites = await findRites(project);

  // rites knows the latest versions, and gives an answer for each tool.
  return typeof rites === 'string'
    ? Promise.all(
        VERSION_TOOLS.map(({ tool, options }) =>
          checkVersion(tool, options, rites, project, env),
        ),
      )
    : [rites];
}
