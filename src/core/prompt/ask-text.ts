/**
 * @file A question with a free answer.
 */

import type { LineReader } from './line-reader.ts';
import type { Question } from './prompter.ts';

/**
 * Asks until the answer is valid. An empty answer takes the default.
 * @param question - What to ask, with its default.
 * @param reader - It writes the question, and reads the answer.
 * @returns The answer.
 */
export async function askText(
  question: Question<string>,
  reader: LineReader,
): Promise<string> {
  const hint = question.default ? ` (${question.default})` : '';

  // Ask again after an empty answer, unless there is a default.
  for (;;) {
    const answer = await reader.ask(`? ${question.message}${hint}: `);

    if (answer !== '') {
      return answer;
    }

    if (question.default !== undefined) {
      return question.default;
    }
  }
}
