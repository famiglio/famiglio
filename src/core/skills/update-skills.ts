/**
 * @file Updates some skills of a project to their latest version.
 */

import { Problem } from '../errors/problem.ts';
import { run } from '../process/run.ts';
import { parseCheck } from './parse-check.ts';
import { SKILLS_PROGRAM } from './skills-program.ts';

/**
 * Updates the skills with these names, and no other one. It replaces their
 * files, also when somebody edited them.
 * @param names - The skills to update. Without names, `skills` would update all
 *   of them.
 * @param project - The folder of the project.
 * @param env - The environment, which can turn the telemetry off.
 * @returns The names that `skills` says it updated.
 * @throws {Problem} When it gives no answer.
 */
export async function updateSkills(
  names: readonly string[],
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<string[]> {
  if (names.length === 0) {
    return [];
  }

  const result = await run(
    'npx',
    [
      '--yes',
      SKILLS_PROGRAM,
      'update',
      ...names,
      '--project',
      '--yes',
      '--json',
    ],
    { cwd: project, env },
  );
  const skills = parseCheck(result.stdout);

  if (skills === undefined) {
    throw new Problem({
      what: 'skills did not say which skills it updated.',
      why: result.stderr.trim() || 'It gave no list that famiglio can read.',
      next: 'Look at what changed with git status, then run the command again.',
    });
  }

  // One skill can fail while the others work, so read the answer for each.
  return skills
    .filter((skill) => skill['status'] === 'updated')
    .map((skill) => String(skill['name']));
}
