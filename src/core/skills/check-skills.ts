/**
 * @file Asks `skills` what changed in the skills of a project.
 */

import { Problem } from '../errors/problem.ts';
import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { run } from '../process/run.ts';
import { parseCheck } from './parse-check.ts';
import { SKILLS_PROGRAM } from './skills-program.ts';

/**
 * Asks `skills` about each skill of the project. It only reads.
 * @param project - The folder of the project.
 * @param env - The environment, which can turn the telemetry off.
 * @returns What it says about each skill, or undefined when the project has no
 *   record of skills.
 * @throws {Problem} When it gives no answer: then nobody knows what an update
 *   would replace.
 */
export async function checkSkills(
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Record<string, unknown>[] | undefined> {
  const lock = await readText(resolveInside(project, 'skills-lock.json'));

  // Without the record, `skills` would look at the skills of the user.
  if (lock === undefined) {
    return undefined;
  }

  // It exits with 1 also when it finds something, so only the JSON counts.
  const result = await run(
    'npx',
    ['--yes', SKILLS_PROGRAM, 'check', '--json', '--project'],
    { cwd: project, env },
  );
  const skills = parseCheck(result.stdout);

  // Without an answer, stop: a guess could delete the changes of somebody.
  if (skills === undefined) {
    throw new Problem({
      what: 'skills did not say which skills changed.',
      why: result.stderr.trim() || 'It gave no list that famiglio can read.',
      next: 'Check your connection, then run the command again.',
    });
  }

  return skills;
}
