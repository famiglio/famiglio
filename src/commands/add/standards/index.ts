/**
 * @file `famiglio add standards`: the standards of rede.
 */

import type { CommandContext } from '../../../core/args/command-context.ts';
import type { CommandInput } from '../../../core/args/command-input.ts';
import { EXIT } from '../../../core/errors/exit.ts';
import { Problem } from '../../../core/errors/problem.ts';
import { UsageError } from '../../../core/errors/usage-error.ts';
import { checkPrograms } from '../../../core/process/check-programs.ts';
import { projectFolder } from '../../../core/project/project-folder.ts';
import { downloadRede } from '../../../core/rede/download-rede.ts';
import { addStandards } from '../../../core/standards/add-standards.ts';
import { chooseStandards } from '../../../core/standards/choose-standards.ts';
import { refuseOptions } from '../refuse-options.ts';
import { askStandards } from './ask-standards.ts';
import { reportStandards } from './report-standards.ts';

/**
 * Adds or updates the standards of rede.
 * @param names - What the person typed after `standards`.
 * @param input - The options of the command.
 * @param context - The folder, the output and the settings.
 * @returns The exit code.
 */
export async function addStandardsPart(
  names: readonly string[],
  input: CommandInput,
  context: CommandContext,
): Promise<number> {
  const { values, usage } = input;

  // 1. Check the command line, before any work.
  refuseOptions('standards', ['scope'], input);
  const kinds = Array.isArray(values['for']) ? values['for'].map(String) : [];
  const shouldAsk = names.length === 0 && kinds.length === 0;

  // Nobody can answer a question without a terminal.
  if (shouldAsk && !context.settings.interactive) {
    throw new UsageError(
      'the standards are missing: without a terminal, famiglio cannot ask for them. Give their names, or --for.',
      usage,
    );
  }

  // 2. Check the program, and find the project.
  await checkPrograms(
    [{ program: 'git', why: 'to get the standards' }],
    context.settings.path,
  );

  const project = await projectFolder(context);
  const { output } = context;

  // 3. Get the latest rede, because the choice depends on what it has.
  const rede = await output.during(
    'Getting the latest standards of rede',
    async () => downloadRede(context.env),
  );

  // 4. Choose the standards, from the command line or with a question.
  const chosen = shouldAsk
    ? await askStandards(rede, usage, context)
    : chooseStandards(rede, names, kinds, usage);

  // 5. Write them in the project.
  const result = await addStandards(
    project,
    rede,
    chosen,
    values['force'] === true,
  );

  // 6. Say what happened. A copy that stays old is a failure to fix.
  reportStandards(result, rede.version, context);

  if (result.kept.length > 0) {
    throw new Problem({
      what: `These standards stay as they are: ${result.kept.join(', ')}.`,
      why: 'Their text is not the one that famiglio wrote, so somebody can have edited them.',
      next: 'Move the changes of the project to docs/standards/<standard>.local.md, then run the command again with --force.',
    });
  }

  return EXIT.ok;
}
