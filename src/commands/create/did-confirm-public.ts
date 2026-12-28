/**
 * @file Asks again before a public repository, which other people can see at
 *   once.
 */

import type { Prompter } from '../../core/prompt/prompter.ts';

/**
 * Asks if the repository on GitHub can be public. Without an answer, it cannot.
 * @param repository - The repository, such as `luna/moon`.
 * @param prompter - It asks the question.
 * @returns True to create it.
 */
export async function didConfirmPublic(
  repository: string,
  prompter: Prompter,
): Promise<boolean> {
  return prompter.confirm({
    message: `Everyone can see ${repository} on GitHub. Create it? With no, the project stays only on this computer`,
    option: '--github public',
    default: false,
  });
}
