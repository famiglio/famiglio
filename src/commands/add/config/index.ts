/**
 * @file `famiglio add config`: the configurations of spellbook.
 */

import type { CommandContext } from '../../../core/args/command-context.ts';
import type { CommandInput } from '../../../core/args/command-input.ts';
import { CONFIG_NAMES } from '../../../core/configs/configs.ts';
import { findRivals } from '../../../core/configs/find-rivals.ts';
import { parseConfigs } from '../../../core/configs/parse-configs.ts';
import { writeConfigs } from '../../../core/configs/write-configs.ts';
import { EXIT } from '../../../core/errors/exit.ts';
import { Problem } from '../../../core/errors/problem.ts';
import { UsageError } from '../../../core/errors/usage-error.ts';
import { checkPrograms } from '../../../core/process/check-programs.ts';
import { projectFolder } from '../../../core/project/project-folder.ts';
import { createPrompter } from '../../../core/prompt/create-prompter.ts';
import { refuseOptions } from '../refuse-options.ts';
import { askConfigs } from './ask-configs.ts';
import { installPackages } from './install-packages.ts';
import { reportConfigs } from './report-configs.ts';
import { shouldReplace } from './should-replace.ts';

/**
 * Installs the packages of the configurations, and writes their files.
 * @param names - What the person typed after `config`.
 * @param input - The options of the command.
 * @param context - The folder, the output and the settings.
 * @returns The exit code.
 */
export async function addConfigPart(
  names: readonly string[],
  input: CommandInput,
  context: CommandContext,
): Promise<number> {
  const { output, settings } = context;
  const { usage, values } = input;

  // 1. Check the command line, before any work.
  refuseOptions('config', ['for', 'scope'], input);

  const given = parseConfigs(names.join(' '), usage);

  // Nobody can answer a question without a terminal.
  if (given.length === 0 && !settings.interactive) {
    throw new UsageError(
      `the names are missing: without a terminal, famiglio cannot ask for them. Give one or more of: ${CONFIG_NAMES.join(', ')}.`,
      usage,
    );
  }

  // 2. Find the project.
  await checkPrograms(
    [{ program: 'git', why: 'to find the project' }],
    settings.path,
  );

  const project = await projectFolder(context);

  // One prompter asks all the questions: a second one could lose the answers
  // that the first one already read.
  const prompter = createPrompter({
    input: context.stdin,
    output: context.stderr,
    interactive: settings.interactive,
    yes: false,
    usage,
  });

  try {
    const chosen =
      given.length > 0 ? given : await askConfigs(prompter, usage, context);

    // 3. Install the packages that are missing, which have the files.
    await installPackages(project, chosen, context);

    // 4. Write the files, and ask before one with another text goes.
    const result = await writeConfigs(
      project,
      chosen,
      async (original) =>
        values['force'] === true ||
        shouldReplace(original, project, prompter, context),
    );

    // 5. Say what happened.
    reportConfigs(result, await findRivals(project, chosen), output);

    // In a script this is a failure, because the person did not choose it.
    if (result.kept.length > 0 && !settings.interactive) {
      throw new Problem({
        what: `These files stay as they are: ${result.kept.join(', ')}.`,
        why: 'Their text is not the one of spellbook, so somebody can have edited them.',
        next: 'Run the command again in a terminal to choose for each file, or with --force to replace them all.',
      });
    }

    return EXIT.ok;
  } finally {
    prompter.close();
  }
}
