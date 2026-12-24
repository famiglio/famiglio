/**
 * @file What a command gets from the process that runs it.
 */

import type { Readable } from 'node:stream';

import type { Output } from '../output/output.ts';
import type { TextStream } from '../output/text-stream.ts';
import type { Settings } from '../settings/settings.ts';

/**
 * What a command gets from the process that runs it.
 */
export interface CommandContext {
  /**
   * The folder that the person runs the command in.
   */
  cwd: string;
  /**
   * The environment variables, for the programs that the command starts.
   */
  env: NodeJS.ProcessEnv;
  /**
   * The settings of this run.
   */
  settings: Readonly<Settings>;
  /**
   * Prints the results, the progress and the warnings.
   */
  output: Output;
  /**
   * The input of the answers.
   */
  stdin: Readable;
  /**
   * The output of the questions.
   */
  stderr: TextStream;
}
