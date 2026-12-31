/**
 * @file What `main` gets from the process: the streams, the environment and the
 *   folder.
 */

import type { Readable, Writable } from 'node:stream';

import type { TextStream } from './core/output/text-stream.ts';
import type { TerminalStream } from './core/settings/terminal-stream.ts';

/**
 * The streams and the environment of one run.
 */
export interface MainIo {
  /**
   * The input of the answers.
   */
  stdin: Readable & TerminalStream;
  /**
   * The output of the results.
   */
  stdout: TextStream & TerminalStream;
  /**
   * The output of the progress, the questions and the errors.
   */
  stderr: Writable & TerminalStream;
  /**
   * The environment variables.
   */
  env: NodeJS.ProcessEnv;
  /**
   * The folder that the person runs the command in.
   */
  cwd: string;
}
