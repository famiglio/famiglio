/**
 * @file A question with a fixed list of answers.
 */

import type { LineReader } from './line-reader.ts';
import type { Choice } from './prompter.ts';

/**
 * Asks until the answer is valid. An empty answer takes the default.
 * @param question - What to ask, with its default.
 * @param reader - It writes the question, and reads the answer.
 * @returns The answer.
 */
export async function askChoice<T extends string>(
  question: Choice<T>,
  reader: LineReader,
): Promise<T> {
  // Show the choices with a number, mark the default, and say what each one is.
  const list = question.choices
    .map((choice, index) => {
      const mark = choice === question.default ? ' (default)' : '';
      const description =
        question.describe === undefined ? '' : `: ${question.describe(choice)}`;

      return `  ${index + 1}. ${choice}${mark}${description}`;
    })
    .join('\n');

  // Take a number or a name, and ask again after anything else.
  for (;;) {
    const answer = await reader.ask(`? ${question.message}\n${list}\n> `);

    if (answer === '' && question.default !== undefined) {
      return question.default;
    }

    const byNumber = question.choices[Number(answer) - 1];

    if (byNumber !== undefined && /^\d+$/.test(answer)) {
      return byNumber;
    }

    const byName = question.choices.find((choice) => choice === answer);

    if (byName !== undefined) {
      return byName;
    }
  }
}
