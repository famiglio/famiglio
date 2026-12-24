/**
 * @file Adds the agent skills of the Famiglio tools to a project, with the
 *   `skills` program. Its `skills-lock.json` is the record of what the project
 *   has, so famiglio keeps no other one.
 */

import { Problem, UsageError } from './errors.ts';
import { readText, resolveInside } from './files.ts';
import { run, runOrFail } from './process.ts';
import { isRecord } from './rede.ts';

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
 * @param keep - The skills that must stay as they are.
 */
export async function installSkills(
  source: SkillSource,
  project: string,
  env: NodeJS.ProcessEnv,
  keep: readonly string[] = [],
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
      ...(keep.length > 0 ? ['--exclude', ...keep] : []),
      '--agent',
      'universal',
      'claude-code',
      '--yes',
    ],
    { cwd: project, env },
  );
}

/**
 * Finds the skills that somebody edited after `skills` wrote them.
 * @param sources - The tools to look at.
 * @param project - The folder of the project.
 * @param env - The environment, which can turn the telemetry off.
 * @returns The names of the edited skills, by tool.
 * @throws {Problem} When `skills` gives no answer: then nobody knows what an
 *   update would replace.
 */
export async function editedSkills(
  sources: readonly SkillSource[],
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Map<SkillSource, string[]>> {
  const edited = new Map<SkillSource, string[]>();
  const lock = await readText(resolveInside(project, 'skills-lock.json'));

  // Without the record, `skills` would look at the skills of the user.
  if (lock === undefined) {
    return edited;
  }

  // It exits with 1 also when it finds something, so only the JSON counts.
  const result = await run('npx', ['--yes', PROGRAM, 'check', '--json'], {
    cwd: project,
    env,
  });
  const skills = parseCheck(result.stdout);

  if (skills === undefined) {
    throw new Problem({
      what: 'skills did not say which skills somebody edited.',
      why: result.stderr.trim() || 'It gave no list that famiglio can read.',
      next: 'Run the command again, or use --force to replace every skill.',
    });
  }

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

/**
 * Reads the answer of `skills check --json`.
 * @param text - What it printed on stdout.
 * @returns The skills, or undefined when the text is something else.
 */
function parseCheck(text: string): Record<string, unknown>[] | undefined {
  try {
    const data: unknown = JSON.parse(text);

    return Array.isArray(data) && data.every((skill) => isRecord(skill))
      ? data
      : undefined;
  } catch {
    return undefined;
  }
}
