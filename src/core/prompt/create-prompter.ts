/**
 * @file The questions to the person. Without a terminal, or with `--yes`, a
 *   question never waits: it takes its default, or fails and names the option
 *   that gives the answer.
 */

import { answerWithoutPerson } from './answer-without-person.ts';
import { askChoice } from './ask-choice.ts';
import { askText } from './ask-text.ts';
import { didConfirm } from './did-confirm.ts';
import { createLineReader } from './line-reader.ts';
import type { Prompter, PromptOptions } from './prompter.ts';

/**
 * Makes the prompter of one run.
 * @param options - Where to read and write, and if a person can answer.
 * @returns The functions that ask the questions of this run.
 */
export function createPrompter(options: PromptOptions): Prompter {
  const canAsk = options.interactive && !options.yes;
  const reader = createLineReader(options);

  // Each question goes to the person, or takes its default when nobody can
  // answer.
  return {
    async text(question) {
      return canAsk
        ? askText(question, reader)
        : answerWithoutPerson(question, options);
    },
    async confirm(question) {
      return canAsk
        ? didConfirm(question, reader)
        : answerWithoutPerson(question, options);
    },
    async choose(question) {
      return canAsk
        ? askChoice(question, reader)
        : answerWithoutPerson(question, options);
    },
    close() {
      reader.close();
    },
  };
}
