/**
 * @file Decides if a stream shows colors.
 */

import type { TerminalStream } from './terminal-stream.ts';

/**
 * Decides if a stream shows colors. `FORCE_COLOR` turns them on, and
 * `NO_COLOR` off. Without either of them, only a terminal shows colors.
 * @param env - The environment variables.
 * @param stream - The stream to write to.
 * @returns True when the stream shows colors.
 */
export function canShowColor(
  env: NodeJS.ProcessEnv,
  stream: TerminalStream,
): boolean {
  const force = env['FORCE_COLOR'];

  if (force !== undefined && force !== '') {
    return force !== '0' && force !== 'false';
  }

  if (env['NO_COLOR'] !== undefined && env['NO_COLOR'] !== '') {
    return false;
  }

  return stream.isTTY === true && env['TERM'] !== 'dumb';
}
