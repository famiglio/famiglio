/**
 * @file What famiglio prints. Results go to stdout. Progress, warnings and
 *   errors go to stderr, so that a script can read stdout alone. The progress
 *   has a light witchy tone, but the errors and the help stay plain.
 */

import { describeError } from '../errors/describe-error.ts';
import type { Settings } from '../settings/settings.ts';
import { headerText } from './header-text.ts';
import type { Output } from './output.ts';
import { type Format, paint } from './paint.ts';
import type { TextStream } from './text-stream.ts';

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
