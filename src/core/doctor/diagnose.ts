/**
 * @file Runs the checks of `doctor`. They only read: nothing in the project
 *   changes.
 */

import { checkConfigs } from './check-configs.ts';
import { checkPlugin } from './check-plugin.ts';
import { checkProjectSkills } from './check-project-skills.ts';
import { checkStandards } from './check-standards.ts';
import { checkVersions } from './check-versions.ts';
import type { Finding } from './finding.ts';
import { guard } from './guard.ts';

/**
 * Runs every check, all at the same time.
 * @param project - The folder of the project.
 * @param env - The environment, for the programs.
 * @returns What they found, always in the same order.
 */
export async function diagnose(
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Finding[]> {
  // The parts do not depend on each other, so they run together. `guard` keeps
  // the failure of one away from the others.
  const parts = await Promise.all([
    guard('standards', async () => checkStandards(project, env)),
    guard('skills', async () => checkProjectSkills(project, env)),
    guard('config', async () => checkConfigs(project)),
    guard('plugin', async () => checkPlugin(project, env)),
    guard('versions', async () => checkVersions(project, env)),
  ]);

  return parts.flat();
}
