/**
 * @file Reads the answers of the person, one line at a time.
 */

import { createInterface } from 'node:readline';

import { Problem } from '../errors/problem.ts';
import type { PromptOptions } from './prompter.ts';

/**
 * Writes a question, and reads the line that answers it.
 */
export interface LineReader {
  /**
   * Asks one question.
   */
  ask(message: string): Promise<string>;
  /**
   * Stops reading the input.
   */
  close(): void;
}

/**
 * Makes the reader of one run. It touches the input only at the first
 * question, so that a command without questions never waits.
 * @param options - Where to read and write.
 * @returns The functions that ask and close.
 */
export function createLineReader(
  options: Pick<PromptOptions, 'input' | 'output'>,
): LineReader {
  let lines: AsyncIterator<string> | undefined;
  let readline: ReturnType<typeof createInterface> | undefined;

  return {
    async ask(message) {
      // Start to read at the first question.
      if (lines === undefined) {
        readline = createInterface({ input: options.input, terminal: false });
        // The iterator keeps the lines that arrive before the question.
        lines = readline[Symbol.asyncIterator]();
      }

      options.output.write(message);

      const line = await lines.next();

      // The input can end first, such as with Ctrl+D.
      if (line.done === true) {
        throw new Problem({
          what: 'The input ended before the answer.',
          why: 'famiglio was waiting for an answer to a question.',
          next: 'Run the command again, or give the answers as options.',
        });
      }

      return line.value.trim();
    },
    close() {
      readline?.close();
    },
  };
}
