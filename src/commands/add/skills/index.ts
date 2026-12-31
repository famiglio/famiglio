/**
 * @file `famiglio add skills`: the agent skills of the Famiglio tools.
 */

import type { CommandContext } from '../../../core/args/command-context.ts';
import type { CommandInput } from '../../../core/args/command-input.ts';
import { EXIT } from '../../../core/errors/exit.ts';
import { Problem } from '../../../core/errors/problem.ts';
import { UsageError } from '../../../core/errors/usage-error.ts';
import { checkPrograms } from '../../../core/process/check-programs.ts';
import { projectFolder } from '../../../core/project/project-folder.ts';
import { editedSkills } from '../../../core/skills/edited-skills.ts';
import { installSkills } from '../../../core/skills/install-skills.ts';
import { parseSkills } from '../../../core/skills/parse-skills.ts';
import {
  SKILLS,
  type SkillSource,
} from '../../../core/skills/skill-sources.ts';
import { refuseOptions } from '../refuse-options.ts';
import { askSkills } from './ask-skills.ts';
import { shouldReplace } from './should-replace.ts';

/**
 * Adds the agent skills of the tools, or updates them.
 * @param names - What the person typed after `skills`.
 * @param input - The options of the command.
 * @param context - The folder, the output and the settings.
 * @returns The exit code.
 */
export async function addSkillsPart(
  names: readonly string[],
  input: CommandInput,
  context: CommandContext,
): Promise<number> {
  const { output, settings } = context;

  // 1. Check the command line, before any work.
  refuseOptions('skills', ['for', 'scope'], input);

  const given = parseSkills(names.join(' '), input.usage);

  // Nobody can answer a question without a terminal.
  if (given.length === 0 && !settings.interactive) {
    throw new UsageError(
      `the names are missing: without a terminal, famiglio cannot ask for them. Give one or more of: ${SKILLS.join(', ')}.`,
      input.usage,
    );
  }

  // 2. Check the program, and find the project.
  await checkPrograms(
    [{ program: 'npx', why: 'to get the skills' }],
    settings.path,
  );

  const project = await projectFolder(context);

  // 3. Find out which skills to add.
  const chosen =
    given.length > 0 ? given : await askSkills(input.usage, context);

  // 4. Find the skills that somebody edited. With --force they do not matter.
  const edited =
    input.values['force'] === true
      ? new Map<SkillSource, string[]>()
      : await editedSkills(chosen, project, context.env);
  const editedNames = chosen.flatMap((source) => edited.get(source) ?? []);

  // A person can decide to lose the changes, and a script never does.
  const canReplace =
    editedNames.length > 0 &&
    settings.interactive &&
    (await shouldReplace(editedNames, input.usage, context));

  // 5. Install the skills, and leave out the ones to keep.
  for (const source of chosen) {
    await output.during(`Adding the skills of ${source}`, async (onLine) =>
      installSkills(
        source,
        project,
        context.env,
        canReplace ? [] : edited.get(source),
        onLine,
      ),
    );
  }

  output.done(`The project has the skills of ${chosen.join(', ')}`);

  // 6. Say which ones stay. In a script this is a failure, because the person did
  // not choose it.
  if (!canReplace && editedNames.length > 0) {
    if (!settings.interactive) {
      throw new Problem({
        what: `These skills stay as they are: ${editedNames.join(', ')}.`,
        why: 'Somebody edited them after they were added.',
        next: 'To replace them, run the command again with --force.',
      });
    }

    output.warn(`these skills stay as they are: ${editedNames.join(', ')}`);
  }

  return EXIT.ok;
}
