/**
 * @file Adds the agent skills of the Famiglio tools to a project, with the
 *   `skills` program. Its `skills-lock.json` is the record of what the project
 *   has, so famiglio keeps no other one.
 */

import { UsageError } from './errors.ts';
import { runOrFail } from './process.ts';

/**
 * The tools with skills. Each one is a repository of famiglio on GitHub.
 */
export const SKILLS = ['rites', 'cantrips', 'spellbook'] as const;

/**
 * The name of a tool with skills.
 */
export type SkillSource = (typeof SKILLS)[number];

/**
 * What the help says about the telemetry of `skills`.
 */
export const TELEMETRY_NOTE =
  'The skills program has its own telemetry. DISABLE_TELEMETRY=1 or DO_NOT_TRACK=1 turns it off.';

/**
 * The version of `skills`: a new major one could change its options.
 */
const PROGRAM = 'skills@1';

/**
 * Reads the names of the tools, or their numbers in the list, with spaces or
 * commas between them.
 * @param text - What the person typed.
 * @param usage - The usage of the command, for the error.
 * @returns The tools, once each, in the order of the list.
 * @throws {UsageError} When a name does not exist.
 */
export function parseSkills(text: string, usage: string): SkillSource[] {
  const words = text.split(/[\s,]+/).filter((word) => word !== '');
  const names = words.map((word) =>
    /^\d+$/.test(word) ? (SKILLS[Number(word) - 1] ?? word) : word,
  );

  for (const name of names) {
    if (SKILLS.every((known) => known !== name)) {
      throw new UsageError(
        `there are no skills of "${name}". Use one or more of: ${SKILLS.join(', ')}.`,
        usage,
      );
    }
  }

  return SKILLS.filter((known) => names.includes(known));
}

/**
 * Adds all the skills of a tool, or updates them. It names the agents, so that
 * the result is the same on every computer: `.agents/skills/`, which most
 * agents read, and links in `.claude/skills/` for Claude Code.
 * @param source - The tool.
 * @param project - The folder of the project.
 * @param env - The environment, which can turn the telemetry off.
 */
export async function installSkills(
  source: SkillSource,
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<void> {
  await runOrFail(
    'npx',
    [
      // The first one is for npx, and the last one for skills: ask nothing.
      '--yes',
      PROGRAM,
      'add',
      `famiglio/${source}`,
      '--skill',
      '*',
      '--agent',
      'universal',
      'claude-code',
      '--yes',
    ],
    { cwd: project, env },
  );
}
