/**
 * @file Shows that a long step goes on, in a terminal.
 */

import type { Writable } from 'node:stream';
import { stripVTControlCharacters } from 'node:util';

import yoctoSpinner from 'yocto-spinner';

import type { Work } from './output.ts';
import { progressText } from './progress-text.ts';

/**
 * The small stars of the spinner, one after the other.
 */
const FRAMES = ['⋆', '⁺', '₊', '˚'];

/**
 * How often the star changes, in milliseconds.
 */
const INTERVAL = 150;

/**
 * Does the work of a step, with a spinner until it ends or fails. Ctrl+C stops
 * famiglio with the exit code 130, and the terminal stops the program too.
 * @param step - What famiglio is doing.
 * @param work - The work, which can give the lines of a program.
 * @param stream - The terminal.
 * @returns What the work gives back.
 */
export async function withSpinner<T>(
  step: string,
  work: Work<T>,
  stream: Writable & { columns?: number },
): Promise<T> {
  const start = Date.now();
  let last = '';

  // The width can change while the step runs, so read it each time.
  const text = (): string =>
    progressText(step, Date.now() - start, last, stream.columns || 80);
  const spinner = yoctoSpinner({
    stream,
    text: text(),
    color: 'magenta',
    spinner: { frames: FRAMES, interval: INTERVAL },
  }).start();

  // A program can print hundreds of lines a second: show only the last one.
  const timer = setInterval(() => {
    spinner.text = text();
  }, INTERVAL);

  try {
    return await work((line) => {
      // Some programs draw frames: a line without words says nothing.
      if (/[\p{L}\p{N}]/u.test(stripVTControlCharacters(line))) {
        last = line;
      }
    });
  } finally {
    clearInterval(timer);
    spinner.stop();
  }
}
