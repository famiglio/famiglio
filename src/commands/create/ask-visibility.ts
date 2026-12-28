/**
 * @file Asks if the project goes on GitHub too.
 */

import type { CommandContext } from '../../core/args/command-context.ts';
import type { Prompter } from '../../core/prompt/prompter.ts';
import { ownerFromGh } from './owner-from-gh.ts';
import { VISIBILITIES, type Visibility } from './visibilities.ts';

/**
 * Asks if the project goes on GitHub too. Without an answer, it does not. When
 * `gh` cannot do it, there is no question.
 * @param repository - The repository, such as `luna/moon`.
 * @param context - The environment and the folders of the programs.
 * @param prompter - It asks the question.
 * @returns The visibility, or undefined to create nothing on GitHub.
 */
export async function askVisibility(
  repository: string,
  context: CommandContext,
  prompter: Prompter,
): Promise<Visibility | undefined> {
  if ((await ownerFromGh(context)) === undefined) {
    return undefined;
  }

  const answer = await prompter.choose<Visibility | 'no'>({
    message: `Create ${repository} on GitHub, and push the first commit`,
    option: '--github',
    choices: ['no', ...VISIBILITIES],
    default: 'no',
  });

  return answer === 'no' ? undefined : answer;
}
