/**
 * @file The problem of settings that famiglio cannot change safely.
 */

import { Problem } from '../errors/problem.ts';
import { CLAUDE_SETTINGS } from './claude-settings.ts';

/**
 * Makes the problem of settings that famiglio cannot change safely.
 * @param why - What is wrong in them.
 * @param cause - The original error, if there is one.
 * @param file - The path of the file.
 * @returns An error that tells the person to correct the file.
 */
export function wrongSettings(
  why: string,
  cause?: unknown,
  file = CLAUDE_SETTINGS,
): Problem {
  return new Problem({
    what: `famiglio cannot read ${file}.`,
    why,
    next: 'Correct the file, then run the command again.',
    cause,
  });
}
