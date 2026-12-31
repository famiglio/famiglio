/**
 * @file The programs that `create` needs, so that it can check them before it
 *   starts.
 */

import type { Need } from '../../core/process/check-programs.ts';
import { TEMPLATE_DETAILS } from './template-details.ts';
import type { TemplateName } from './templates.ts';

/**
 * Lists the programs that `create` needs.
 * @param template - The template of the project.
 * @param shouldInstall - True to install the tools of the project.
 * @param canAddSkills - False when the person wants no skills.
 * @param requiresGithub - True to create the repository on GitHub.
 * @returns The programs, and why.
 */
export function neededPrograms(
  template: TemplateName,
  shouldInstall: boolean,
  canAddSkills: boolean,
  requiresGithub: boolean,
): Need[] {
  const needs: Need[] = [{ program: 'git', why: 'to make the first commit' }];

  const { checks, installer } = TEMPLATE_DETAILS[template];

  if (shouldInstall && checks.length > 0) {
    needs.push({ program: 'node', why: 'to run the checks of the project' });
  }

  if (shouldInstall) {
    needs.push({ program: 'pnpm', why: 'to install the tools' });
  }

  if (shouldInstall && installer !== undefined) {
    needs.push({ program: installer.program, why: installer.why });
  }

  if (canAddSkills) {
    needs.push({ program: 'npx', why: 'to get the agent skills' });
  }

  if (requiresGithub) {
    needs.push({ program: 'gh', why: 'to create the repository on GitHub' });
  }

  return needs;
}
