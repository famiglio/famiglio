/**
 * @file The programs that `create` needs, so that it can check them before it
 *   starts.
 */

import type { Need } from '../../core/process/check-programs.ts';

/**
 * Lists the programs that `create` needs.
 * @param shouldInstall - True to install the tools of the project.
 * @param canAddSkills - False when the person wants no skills.
 * @param requiresGithub - True to create the repository on GitHub.
 * @returns The programs, and why.
 */
export function neededPrograms(
  shouldInstall: boolean,
  canAddSkills: boolean,
  requiresGithub: boolean,
): Need[] {
  const needs: Need[] = [{ program: 'git', why: 'to make the first commit' }];

  if (shouldInstall) {
    needs.push({ program: 'pnpm', why: 'to install the tools' });
  }

  if (canAddSkills) {
    needs.push({ program: 'npx', why: 'to get the agent skills' });
  }

  if (requiresGithub) {
    needs.push({ program: 'gh', why: 'to create the repository on GitHub' });
  }

  return needs;
}
