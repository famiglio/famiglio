/**
 * @file Shows the difference of a configuration file, and asks what to do.
 */

import type { CommandContext } from '../../../core/args/command-context.ts';
import type { OriginalFile } from '../../../core/configs/original-file.ts';
import { run } from '../../../core/process/run.ts';
import type { Prompter } from '../../../core/prompt/prompter.ts';

/**
 * Shows what would change in a file, and asks whether to replace it. Without a
 * terminal, the file stays.
 * @param original - The file of the package.
 * @param project - The folder of the project.
 * @param prompter - Asks the questions of this run.
 * @param context - The streams and the settings.
 * @returns True when the person wants the file of the package.
 */
export async function shouldReplace(
  original: OriginalFile,
  project: string,
  prompter: Prompter,
  context: CommandContext,
): Promise<boolean> {
  // Git exits with 1 when the files differ, so this is not a failure.
  const { stdout } = await run(
    'git',
    [
      'diff',
      '--no-index',
      '--no-ext-diff',
      '--no-color',
      '--',
      original.path,
      original.source,
    ],
    { cwd: project, env: context.env },
  );

  context.stderr.write(`\n${stdout}\n`);

  if (!context.settings.interactive) {
    return false;
  }

  return await prompter.confirm({
    message: `Replace ${original.path} with the one of spellbook, and lose the lines with "-"?`,
    option: '--force',
    default: false,
  });
}
