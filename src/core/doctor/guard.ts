/**
 * @file Keeps the failure of one check away from the other ones.
 */

import { Problem } from '../errors/problem.ts';
import type { Finding } from './finding.ts';

/**
 * Turns the failure of a check into a finding, so that the other checks still
 * give their results.
 * @param part - The part of the project.
 * @param check - The check to run.
 * @returns What the check found, or why it could not run.
 */
export async function guard(
  part: Finding['part'],
  check: () => Promise<Finding[]>,
): Promise<Finding[]> {
  try {
    return await check();
  } catch (error) {
    const isProblem = error instanceof Problem;
    const message = error instanceof Error ? error.message : String(error);

    return [
      {
        part,
        name: null,
        status: 'unknown',
        message: isProblem ? `${message} ${error.why}` : message,
        fix: isProblem ? error.next : 'Run the command again.',
      },
    ];
  }
}
