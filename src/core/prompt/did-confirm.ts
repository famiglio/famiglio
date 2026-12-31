/**
 * @file A yes or no question.
 */

import { confirm } from '@clack/prompts';

import { answerOrStop } from './answer-or-stop.ts';
import type { PromptStreams, Question } from './prompter.ts';

/**
 * Asks for a yes or a no. Without a default, no is selected.
 * @param question - What to ask, with its default.
 * @param streams - Where to read and write.
 * @returns The answer.
 */
export async function didConfirm(
  question: Question<boolean>,
  streams: PromptStreams,
): Promise<boolean> {
  const answer = await confirm({
    input: streams.input,
    output: streams.output,
    message: question.message,
    initialValue: question.default ?? false,
  });

  return answerOrStop(answer);
}
