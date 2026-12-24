/**
 * @file The answer to a question that nobody can see.
 */

import { UsageError } from '../errors/usage-error.ts';
import type { PromptOptions, Question } from './prompter.ts';

/**
 * Gives the default of a question, when famiglio cannot ask it.
 * @param question - What to ask, with its default.
 * @param options - The settings, to say why famiglio cannot ask.
 * @returns The default.
 * @throws {UsageError} When the question has no default. It names the option
 *   that gives the answer.
 */
export function answerWithoutPerson<T>(
  question: Question<T>,
  options: Pick<PromptOptions, 'yes' | 'usage'>,
): T {
  if (question.default !== undefined) {
    return question.default;
  }

  const reason = options.yes ? 'with --yes' : 'without a terminal';

  throw new UsageError(
    `${question.option} is missing: ${reason}, famiglio cannot ask for it.`,
    options.usage,
  );
}
