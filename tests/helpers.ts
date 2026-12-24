/**
 * @file Fake streams and temporary folders for the tests.
 */

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PassThrough } from 'node:stream';

import { afterEach } from 'vitest';

/**
 * A stream that keeps what the code writes to it.
 */
export interface Collector {
  /**
   * True when the stream acts as a terminal.
   */
  isTTY: boolean;
  /**
   * All the text that the code wrote.
   */
  text: string;
  /**
   * Keeps the text.
   */
  write(chunk: string): boolean;
}

/**
 * Makes a stream that keeps what the code writes to it.
 * @param isTTY - True to act as a terminal.
 * @returns The stream.
 */
export function collector(isTTY = false): Collector {
  const stream: Collector = {
    isTTY,
    text: '',
    write(chunk) {
      stream.text += chunk;

      return true;
    },
  };

  return stream;
}

/**
 * Makes an input stream, with the lines of a person when there are any.
 * @param isTTY - True to act as a terminal.
 * @param lines - The lines to send, then the input ends.
 * @returns The stream.
 */
export function input(
  isTTY: boolean,
  lines?: readonly string[],
): PassThrough & { isTTY: boolean } {
  const stream = Object.assign(new PassThrough(), { isTTY });

  if (lines !== undefined) {
    stream.end(lines.map((line) => `${line}\n`).join(''));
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
