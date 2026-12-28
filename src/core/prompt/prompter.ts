/**
 * @file The types of the questions to the person.
 */

import type { Readable } from 'node:stream';

import type { TextStream } from '../output/text-stream.ts';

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
  /**
   * Says what a choice is, in a few words. Without it, the list has only names.
   */
  describe?: (choice: T) => string;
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
