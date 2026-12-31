/**
 * @file The settings that come from the environment. They are read once, when
 *   the command starts, and the rest of the CLI gets them from here.
 */

import { canShowColor } from './can-show-color.ts';
import { canShowProgress } from './can-show-progress.ts';
import type { Settings } from './settings.ts';
import type { TerminalStream } from './terminal-stream.ts';

/**
 * Reads the settings from the environment and the streams.
 * @param env - The environment variables, such as `process.env`.
 * @param streams - The standard streams of the process.
 * @param streams.stdin - The input, to know if a person can answer.
 * @param streams.stdout - The output of the results.
 * @param streams.stderr - The output of the errors and the questions.
 * @returns The settings, which do not change after this.
 */
export function readSettings(
  env: NodeJS.ProcessEnv,
  streams: {
    stdin: TerminalStream;
    stdout: TerminalStream;
    stderr: TerminalStream;
  },
): Readonly<Settings> {
  return Object.freeze({
    colorStdout: canShowColor(env, streams.stdout),
    colorStderr: canShowColor(env, streams.stderr),
    progress: canShowProgress(env, streams.stderr),
    interactive: streams.stdin.isTTY === true && streams.stderr.isTTY === true,
    path: env['PATH'] ?? '',
  });
}
