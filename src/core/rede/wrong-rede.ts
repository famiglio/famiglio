/**
 * @file The problem of a version of rede that famiglio cannot use.
 */

import { Problem } from '../errors/problem.ts';

/**
 * Makes the problem of a version of rede that famiglio cannot use.
 * @param why - What is wrong in it.
 * @returns The problem.
 */
export function wrongRede(why: string): Problem {
  return new Problem({
    what: 'famiglio cannot use the latest version of rede.',
    why: `In it, ${why}.`,
    next: 'Update famiglio. If it is the latest version, report it at https://github.com/famiglio/famiglio/issues.',
  });
}
