/**
 * @file Puts back the original files of some skills.
 */

import { runOrFail } from '../process/run-or-fail.ts';
import { SKILLS_PROGRAM } from './skills-program.ts';

/**
 * Adds skills again over the ones of the project, which loses the changes in
 * them. `skills update` does not do it: it leaves an edited skill as it is when
 * its repository has nothing newer.
 * @param source - The repository of the skills, such as `famiglio/rites`.
 * @param names - The skills to put back.
 * @param project - The folder of the project.
 * @param env - The environment, which can turn the telemetry off.
 */
export async function restoreSkills(
  source: string,
  names: readonly string[],
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<void> {
  await runOrFail(
    'npx',
    [
      '--yes',
      SKILLS_PROGRAM,
      'add',
      source,
      '--skill',
      ...names,
      '--agent',
      'universal',
      'claude-code',
      '--yes',
    ],
    { cwd: project, env },
  );
}
