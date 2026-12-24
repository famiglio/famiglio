/**
 * @file A yes or no question.
 */

import type { LineReader } from './line-reader.ts';
import type { Question } from './prompter.ts';

/**
 * Asks until the answer is valid. An empty answer takes the default.
 * @param question - What to ask, with its default.
 * @param reader - It writes the question, and reads the answer.
 * @returns The answer.
 */
export async function didConfirm(
  question: Question<boolean>,
  reader: LineReader,
): Promise<boolean> {
  const hint =
    question.default === undefined ? 'y/n' : question.default ? 'Y/n' : 'y/N';

  // Ask again until the answer is yes or no.
  for (;;) {
    const reply = await reader.ask(`? ${question.message} (${hint}): `);
    const answer = reply.toLowerCase();

    if (answer === '' && question.default !== undefined) {
      return question.default;
    }

    if (answer === 'y' || answer === 'yes') {
      return true;
    }

    if (answer === 'n' || answer === 'no') {
      return false;
    }
  }
}
