/**
 * @file Adds the skills of one tool to a project. `skills-lock.json` is the
 *   record of what the project has, so famiglio keeps no other one.
 */

import { runOrFail } from '../process/run-or-fail.ts';
import type { SkillSource } from './skill-sources.ts';
import { SKILLS_PROGRAM } from './skills-program.ts';

/**
 * Adds all the skills of a tool, or updates them. It names the agents, so that
 * the result is the same on every computer: `.agents/skills/`, which most
 * agents read, and links in `.claude/skills/` for Claude Code.
 * @param source - The tool.
 * @param project - The folder of the project.
 * @param env - The environment, which can turn the telemetry off.
 * @param keep - The skills that must stay as they are.
 * @param onLine - Gets each line that the program prints.
 */
export async function installSkills(
  source: SkillSource,
  project: string,
  env: NodeJS.ProcessEnv,
  keep: readonly string[] = [],
  onLine?: (line: string) => void,
): Promise<void> {
  await runOrFail(
    'npx',
    [
      // The first one is for npx, and the last one for skills: ask nothing.
      '--yes',
      SKILLS_PROGRAM,
      'add',
      `famiglio/${source}`,
      '--skill',
      '*',
      ...(keep.length > 0 ? ['--exclude', ...keep] : []),
      '--agent',
      'universal',
      'claude-code',
      '--yes',
    ],
    { cwd: project, env, onLine },
  );
}
