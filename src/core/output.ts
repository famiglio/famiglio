/**
 * @file What the CLI prints. Results go to stdout. Progress, warnings and
 *   errors go to stderr, so that a script can read stdout alone. The progress
 *   has a light witchy tone, but the errors and the help stay plain.
 */

import { styleText } from 'node:util';

import { describeError } from './errors.ts';
import { headerText } from './header.ts';
import type { Settings } from './settings.ts';

/**
 * A stream that the CLI writes text to, such as `process.stdout`.
 */
export interface TextStream {
  /**
   * Writes text to the stream.
   */
  write(text: string): unknown;
}

/**
 * The text output of one run.
 */
export interface Output {
  /**
   * Prints the header on stderr, so that stdout has only results.
   */
  header(): void;
  /**
   * Prints a result on stdout, as it is.
   */
  result(text: string): void;
  /**
   * Prints a step of the work on stderr.
   */
  step(text: string): void;
  /**
   * Prints that the work is done, on stdout.
   */
  done(text: string): void;
  /**
   * Prints a warning on stderr.
   */
  warn(text: string): void;
  /**
   * Prints an error on stderr.
   * @returns The exit code for the error.
   */
  error(error: unknown): number;
}

/**
 * A color or a style of `util.styleText`.
 */
type Format = Parameters<typeof styleText>[0];

/**
 * Colors a text, or gives it back as it is.
 * @param hasColor - True when the stream shows colors.
 * @param format - The color or the style.
 * @param text - The text to color.
 * @returns The text, with or without the color.
 */
function paint(hasColor: boolean, format: Format, text: string): string {
  return hasColor ? styleText(format, text, { validateStream: false }) : text;
}

/**
 * Makes the output of one run.
 * @param streams - Where to write.
 * @param streams.stdout - The stream of the results.
 * @param streams.stderr - The stream of the progress and the errors.
 * @param settings - The settings, to know when to use colors.
 * @returns The functions that print for this run.
 */
export function createOutput(
  streams: { stdout: TextStream; stderr: TextStream },
  settings: Pick<Settings, 'colorStdout' | 'colorStderr'>,
): Output {
  const out = (format: Format, text: string): string =>
    paint(settings.colorStdout, format, text);
  const err = (format: Format, text: string): string =>
    paint(settings.colorStderr, format, text);

  return {
    header() {
      streams.stderr.write(`${err('magenta', headerText())}\n\n`);
    },
    result(text) {
      streams.stdout.write(text.endsWith('\n') ? text : `${text}\n`);
    },
    step(text) {
      streams.stderr.write(`${err('magenta', '☾')} ${text}\n`);
    },
    done(text) {
      streams.stdout.write(`${out('green', '✦')} ${text}\n`);
    },
    warn(text) {
      streams.stderr.write(`${err('yellow', 'warning:')} ${text}\n`);
    },
    error(error) {
      const { text, exitCode } = describeError(error);
      const [first = '', ...rest] = text.split('\n');

      streams.stderr.write([err('red', first), ...rest].join('\n'));

      return exitCode;
    },
  };
}
