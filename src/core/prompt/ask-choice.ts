/**
 * @file A question with a fixed list of answers.
 */

import { select } from '@clack/prompts';

import { answerOrStop } from './answer-or-stop.ts';
import type { Choice, PromptStreams } from './prompter.ts';

/**
 * Shows the list, where the person moves with the arrow keys. The default is
 * already selected.
 * @param question - What to ask, with its default.
 * @param streams - Where to read and write.
 * @returns The answer.
 */
export async function askChoice<T extends string>(
  question: Choice<T>,
  streams: PromptStreams,
): Promise<T> {
  const { describe } = question;
  const answer = await select<string>({
    input: streams.input,
    output: streams.output,
    message: question.message,
    // The description is in the label, because the package shows a hint only
    // next to the selected answer.
    options: question.choices.map((choice) => ({
      value: choice,
      label: describe === undefined ? choice : `${choice}: ${describe(choice)}`,
    })),
    ...(question.default !== undefined && { initialValue: question.default }),
  });

  return answerOrStop(answer) as T;
}
