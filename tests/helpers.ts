/**
 * @file Fake streams and temporary folders for the tests.
 */

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PassThrough, Writable } from 'node:stream';

import { afterEach } from 'vitest';

/**
 * A stream that keeps what the code writes to it.
 */
export interface Collector extends Writable {
  /**
   * True when the stream acts as a terminal.
   */
  isTTY: boolean;
  /**
   * The width of the terminal: large, so that no text breaks into lines.
   */
  columns: number;
  /**
   * What a terminal has to move the cursor. Here they do nothing.
   */
  cursorTo(): void;
  moveCursor(): void;
  clearLine(): void;
  /**
   * All the text that the code wrote.
   */
  text: string;
}

/**
 * Makes a stream that keeps what the code writes to it.
 * @param isTTY - True to act as a terminal.
 * @returns The stream.
 */
export function collector(isTTY = false): Collector {
  const stream: Collector = Object.assign(
    new Writable({
      decodeStrings: false,
      write(chunk: string, _encoding, done) {
        stream.text += chunk;
        done();
      },
    }),
    {
      isTTY,
      columns: 1000,
      text: '',
      cursorTo() {},
      moveCursor() {},
      clearLine() {},
    },
  );

  return stream;
}

/**
 * The first character of the keys and the commands of a terminal.
 */
export const ESC = '\u{1B}';

/**
 * The arrow keys, as a terminal sends them.
 */
export const DOWN = `${ESC}[B`;
export const UP = `${ESC}[A`;

/**
 * Ctrl+C, as a terminal in raw mode sends it.
 */
export const CTRL_C = '\u{3}';

/**
 * What a program writes to hide the cursor, and to show it again.
 */
export const HIDE_CURSOR = `${ESC}[?25l`;
export const SHOW_CURSOR = `${ESC}[?25h`;

/**
 * An input stream that acts as the keyboard of a person.
 */
export interface Keyboard extends PassThrough {
  /**
   * True when the stream acts as a terminal.
   */
  isTTY: boolean;
  /**
   * True while the terminal gives each key at once.
   */
  isRaw: boolean;
  /**
   * Changes how the terminal gives the keys.
   */
  setRawMode(isRaw: boolean): void;
}

/**
 * Makes an input stream, with the answers of a person when there are any. A
 * question gets its answer only when it is open, as from a person.
 * @param isTTY - True to act as a terminal.
 * @param answers - The keys for each question, and Enter comes after them. Then
 *   the input ends.
 * @returns The stream.
 */
export function input(isTTY: boolean, answers?: readonly string[]): Keyboard {
  const left = [...(answers ?? [])];
  let isWaiting = false;

  const stream: Keyboard = Object.assign(new PassThrough(), {
    isTTY,
    isRaw: false,
    setRawMode(isRaw: boolean) {
      stream.isRaw = isRaw;

      // An open question reads each key. It can ask for it more than once.
      if (!isRaw || isWaiting || answers === undefined) {
        return;
      }

      isWaiting = true;
      setImmediate(() => {
        isWaiting = false;

        const answer = left.shift();

        if (answer === undefined) {
          stream.end();
        } else {
          stream.write(`${answer}\r`);
        }
      });
    },
  });

  // Without a terminal nobody asks, and the input is only empty.
  if (!isTTY && answers !== undefined) {
    stream.end();
  }

  return stream;
}

const folders: string[] = [];

afterEach(async () => {
  await Promise.all(
    folders
      .splice(0)
      .map((folder) => rm(folder, { recursive: true, force: true })),
  );
});

/**
 * Makes a temporary folder, which is removed after the test.
 * @returns The path of the folder.
 */
export async function temporaryFolder(): Promise<string> {
  const folder = await mkdtemp(path.join(tmpdir(), 'famiglio-test-'));

  folders.push(folder);

  return folder;
}
