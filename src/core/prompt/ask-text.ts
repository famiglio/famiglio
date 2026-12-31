/**
 * @file A question with a free answer.
 */

import { text } from '@clack/prompts';

import { answerOrStop } from './answer-or-stop.ts';
import type { PromptStreams, Question } from './prompter.ts';

/**
 * Asks for a text. An empty answer takes the default, or shows why it is wrong
 * when there is none.
 * @param question - What to ask, with its default.
 * @param streams - Where to read and write.
 * @returns The answer, without spaces around it.
 */
export async function askText(
  question: Question<string>,
  streams: PromptStreams,
): Promise<string> {
  const fallback = question.default;
  const answer = await text({
    input: streams.input,
    output: streams.output,
    message: question.message,
    ...(fallback !== undefined && {
      placeholder: fallback,
      defaultValue: fallback,
    }),
    validate: (value) =>
      fallback === undefined && !value?.trim() ? 'Write an answer.' : undefined,
  });

  // Only spaces are an empty answer too.
  return answerOrStop(answer).trim() || (fallback ?? '');
}
