/**
 * @file What famiglio prints. Results go to stdout. Progress, warnings and
 *   errors go to stderr, so that a script can read stdout alone. The progress
 *   has a light witchy tone, but the errors and the help stay plain.
 */

import type { Writable } from 'node:stream';

import { describeError } from '../errors/describe-error.ts';
import type { Settings } from '../settings/settings.ts';
import { headerText } from './header-text.ts';
import type { Output } from './output.ts';
import { type Format, paint } from './paint.ts';
import type { TextStream } from './text-stream.ts';
import { withSpinner } from './with-spinner.ts';

/**
 * Makes the output of one run.
 * @param streams - Where to write.
 * @param streams.stdout - The stream of the results.
 * @param streams.stderr - The stream of the progress and the errors.
 * @param settings - The settings, to know when to use colors and the spinner.
 * @returns The functions that print for this run.
 */
export function createOutput(
  streams: { stdout: TextStream; stderr: Writable },
  settings: Pick<Settings, 'colorStdout' | 'colorStderr' | 'progress'>,
): Output {
  const out = (format: Format, text: string): string =>
    paint(settings.colorStdout, format, text);
  const err = (format: Format, text: string): string =>
    paint(settings.colorStderr, format, text);

  const step = (text: string): void => {
    streams.stderr.write(`${err('magenta', '☾')} ${text}\n`);
  };

  return {
    header() {
      streams.stderr.write(`${err('magenta', headerText())}\n\n`);
    },
    result(text) {
      streams.stdout.write(text.endsWith('\n') ? text : `${text}\n`);
    },
    step,
    async during(text, work) {
      // Without a terminal, say what starts, because nothing moves.
      if (!settings.progress) {
        step(text);

        return work(() => {});
      }

      // In a terminal, the line takes the place of the spinner, also after a
      // failure: the error then says what went wrong in this step.
      try {
        return await withSpinner(text, work, streams.stderr);
      } finally {
        step(text);
      }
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
