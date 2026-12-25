/**
 * @file Starts another program, which must exit with 0.
 */

import { Problem } from '../errors/problem.ts';
import type { Program } from './programs.ts';
import { run, type RunOptions } from './run.ts';

/**
 * Runs a program, and fails when it does not exit with 0.
 * @param program - The program to start.
 * @param args - Its arguments, one item each: no shell reads them.
 * @param options - The folder and the environment.
 * @returns What the program printed on stdout.
 * @throws {Problem} When the program cannot start, or exits with an error.
 */
export async function runOrFail(
  program: Program,
  args: readonly string[],
  options: RunOptions = {},
): Promise<string> {
  const result = await run(program, args, options);

  if (result.code === 0) {
    return result.stdout;
  }

  // Show all that the program said. Some write their errors on stdout, such as
  // the tools that pnpm starts, while pnpm writes on stderr.
  const output = [result.stdout.trim(), result.stderr.trim()]
    .filter((text) => text !== '')
    .join('\n');

  throw new Problem({
    what: `${program} ${args.join(' ')} failed with exit code ${String(result.code)}.`,
    why: output === '' ? `${program} printed no reason.` : output,
    next: 'Fix what it says, then run the command again.',
  });
}
