/**
 * @file Decides if a stream shows text that moves.
 */

import type { TerminalStream } from './terminal-stream.ts';

/**
 * Decides if a stream shows text that moves, such as a spinner. Only a terminal
 * can, and in CI the text would fill the log.
 * @param env - The environment variables.
 * @param stream - The stream to write to.
 * @returns True when the stream shows text that moves.
 */
export function canShowProgress(
  env: NodeJS.ProcessEnv,
  stream: TerminalStream,
): boolean {
  return stream.isTTY === true && env['TERM'] !== 'dumb' && !('CI' in env);
}
