/**
 * @file Stops the command when the person leaves a question.
 */

import { isCancel } from '@clack/prompts';

import { Problem } from '../errors/problem.ts';

/**
 * Gives back the answer, unless the person left the question.
 * @param answer - What the question gave: an answer, or the sign of a stop.
 * @returns What the person chose or wrote.
 * @throws {Problem} When there is no answer.
 */
export function answerOrStop<T>(answer: T): Exclude<T, symbol> {
  if (isCancel(answer)) {
    throw new Problem({
      what: 'The command stopped at a question.',
      why: 'You pressed Ctrl+C or Esc, or the input ended before the answer.',
      next: 'Run the command again, or give the answers as options.',
    });
  }

  return answer as Exclude<T, symbol>;
}
