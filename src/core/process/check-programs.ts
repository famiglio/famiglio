/**
 * @file Checks that the programs exist, before a command starts its work.
 */

import { Problem } from '../errors/problem.ts';
import { findProgram } from './find-program.ts';
import { type Program, PROGRAMS } from './programs.ts';

/**
 * A program that a command needs, and why.
 */
export interface Need {
  /**
   * The name of the program, such as `git`.
   */
  program: Program;
  /**
   * Why the command needs it, such as "to make the first commit".
   */
  why: string;
}

/**
 * Checks that the programs exist, before the work starts. It names each
 * missing one in the same error, with the reason and where to get it.
 * @param needs - The programs that the command needs, and why.
 * @param searchPath - The value of `PATH`.
 * @throws {Problem} When a program is missing.
 */
export async function checkPrograms(
  needs: readonly Need[],
  searchPath: string,
): Promise<void> {
  // Look for all of them, so that the person can fix everything at once.
  const missing: Need[] = [];

  for (const need of needs) {
    if ((await findProgram(need.program, searchPath)) === undefined) {
      missing.push(need);
    }
  }

  if (missing.length === 0) {
    return;
  }

  // Say what is missing, why it is needed, and where to get it.
  const names = missing.map((need) => need.program).join(', ');

  throw new Problem({
    what: `${names} ${missing.length === 1 ? 'is' : 'are'} missing.`,
    why: missing
      .map((need) => `famiglio needs ${need.program} ${need.why}.`)
      .join(' '),
    next: `Install ${missing
      .map((need) => `${need.program} from ${PROGRAMS[need.program]}`)
      .join(', and ')}, then run the command again.`,
  });
}
