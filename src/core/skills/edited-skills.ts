/**
 * @file Finds the skills that an update would replace, with the changes in
 *   them.
 */

import { checkSkills } from './check-skills.ts';
import type { SkillSource } from './skill-sources.ts';

/**
 * Finds the skills that somebody edited after `skills` wrote them.
 * @param sources - The tools to look at.
 * @param project - The folder of the project.
 * @param env - The environment, which can turn the telemetry off.
 * @returns The names of the edited skills, by tool.
 */
export async function editedSkills(
  sources: readonly SkillSource[],
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Map<SkillSource, string[]>> {
  const edited = new Map<SkillSource, string[]>();

  // A project without skills has nothing to lose.
  const skills = (await checkSkills(project, env)) ?? [];

  // Group the names of the edited skills by the tool that they come from.
  for (const source of sources) {
    const names = skills
      .filter(
        (skill) =>
          skill['source'] === `famiglio/${source}` &&
          skill['modified'] === true,
      )
      .map((skill) => String(skill['name']));

    if (names.length > 0) {
      edited.set(source, names);
    }
  }

  return edited;
}
