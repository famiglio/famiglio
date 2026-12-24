/**
 * @file Explains what is left in the folder when `create` fails halfway.
 */

import { readdir } from 'node:fs/promises';

import { Problem } from '../../core/errors/problem.ts';
import { folderState } from '../../core/files/folder-state.ts';

/**
 * Adds to an error what the command left in the folder.
 * @param error - The error that stopped the command.
 * @param target - The folder of the project.
 * @returns The same error when nothing is left, or a problem that lists it.
 */
export async function withLeftovers(
  error: unknown,
  target: string,
): Promise<unknown> {
  const state = await folderState(target);

  if (state !== 'has-files') {
    return error;
  }

  const entries = await readdir(target);
  const message = error instanceof Error ? error.message : String(error);

  return new Problem({
    what: `The project is not finished: ${message}`,
    why: error instanceof Problem ? error.why : 'A step failed.',
    next: `${target} still has: ${entries.toSorted((a, b) => a.localeCompare(b)).join(', ')}. Fix the reason, delete them, and run the command again.`,
    cause: error,
  });
}
