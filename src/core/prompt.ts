/**
 * @file The questions to the person. Without a terminal, or with `--yes`, a
 *   question never waits: it takes its default, or fails and names the option
 *   that gives the answer.
 */

import { createInterface } from 'node:readline';
import type { Readable } from 'node:stream';

import { Problem, UsageError } from './errors.ts';
import type { TextStream } from './output.ts';

/**
 * One question.
 */
export interface Question<T> {
  /**
   * The text of the question, without the default.
   */
  message: string;
  /**
   * The option that gives the answer without a question, such as `--template`.
   */
  option: string;
  /**
   * The answer without a person. Without it, the command fails.
   */
  default?: T;
}

/**
 * A question with a fixed list of answers.
 */
export interface Choice<T extends string> extends Question<T> {
  /**
   * The answers that the person can choose.
   */
  choices: readonly T[];
}

/**
 * Asks the questions of one run.
 */
export interface Prompter {
  /**
   * Asks for a text. An empty answer takes the default.
   */
  text(question: Question<string>): Promise<string>;
  /**
   * Asks a yes or no question.
   */
  confirm(question: Question<boolean>): Promise<boolean>;
  /**
   * Asks for one of a list of answers, by number or by name.
   */
  choose<T extends string>(question: Choice<T>): Promise<T>;
  /**
   * Stops reading the input.
   */
  close(): void;
}

/**
 * How the prompter reads and writes.
 */
export interface PromptOptions {
  /**
   * The input of the answers.
   */
  input: Readable;
  /**
   * The output of the questions: stderr, so that stdout has only results.
   */
  output: TextStream;
  /**
   * True when a person can answer in a terminal.
   */
  interactive: boolean;
  /**
   * True with `--yes`: take every default, and ask nothing.
   */
  yes: boolean;
  /**
   * The usage of the command, for the error of a missing option.
   */
  usage: string;
}

/**
 * Makes the prompter of one run.
 * @param options - Where to read and write, and if a person can answer.
 * @returns The functions that ask the questions of this run.
 */
export function createPrompter(options: PromptOptions): Prompter {
  let lines: AsyncIterator<string> | undefined;
  let readline: ReturnType<typeof createInterface> | undefined;

  const canAsk = options.interactive && !options.yes;

  const answerWithout = <T>(question: Question<T>): T => {
    if (question.default !== undefined) {
      return question.default;
    }

    const reason = options.yes ? 'with --yes' : 'without a terminal';

    throw new UsageError(
      `${question.option} is missing: ${reason}, famiglio cannot ask for it.`,
      options.usage,
    );
  };

  const ask = async (message: string): Promise<string> => {
    if (lines === undefined) {
      readline = createInterface({ input: options.input, terminal: false });
      // The iterator keeps the lines that arrive before the question.
      lines = readline[Symbol.asyncIterator]();
    }

    options.output.write(message);

    const line = await lines.next();

    if (line.done === true) {
      throw new Problem({
        what: 'The input ended before the answer.',
        why: 'famiglio was waiting for an answer to a question.',
        next: 'Run the command again, or give the answers as options.',
      });
    }

    return line.value.trim();
  };

  return {
    async text(question) {
      if (!canAsk) {
        return answerWithout(question);
      }

      const hint = question.default ? ` (${question.default})` : '';

      for (;;) {
        const answer = await ask(`? ${question.message}${hint}: `);

        if (answer !== '') {
          return answer;
        }

        if (question.default !== undefined) {
          return question.default;
        }
      }
    },

    async confirm(question) {
      if (!canAsk) {
        return answerWithout(question);
      }

      const hint =
        question.default === undefined
          ? 'y/n'
          : question.default
            ? 'Y/n'
            : 'y/N';

      for (;;) {
        const reply = await ask(`? ${question.message} (${hint}): `);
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
    },

    async choose(question) {
      if (!canAsk) {
        return answerWithout(question);
      }

      const list = question.choices
        .map((choice, index) => {
          const mark = choice === question.default ? ' (default)' : '';

          return `  ${index + 1}. ${choice}${mark}`;
        })
        .join('\n');

      for (;;) {
        const answer = await ask(`? ${question.message}\n${list}\n> `);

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
    },

    close() {
      readline?.close();
    },
  };
}
