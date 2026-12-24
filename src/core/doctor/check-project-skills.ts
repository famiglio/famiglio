/**
 * @file The check of the agent skills.
 */

import { checkSkills } from '../skills/check-skills.ts';
import { SKILLS } from '../skills/skill-sources.ts';
import { describeSkill } from './describe-skill.ts';
import type { Finding } from './finding.ts';

/**
 * Asks `skills` about each skill of the project.
 * @param project - The folder of the project.
 * @param env - The environment, which can turn the telemetry off.
 * @returns A finding for each skill.
 */
export async function checkProjectSkills(
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Finding[]> {
  // `skills` compares each one with its repository.
  const skills = await checkSkills(project, env);

  if (skills === undefined || skills.length === 0) {
    return [
      {
        part: 'skills',
        name: null,
        status: 'missing',
        message: 'The project has no agent skills.',
        fix: `famiglio add skills ${SKILLS.join(' ')}`,
      },
    ];
  }

  return skills.map((skill) => describeSkill(skill));
}
