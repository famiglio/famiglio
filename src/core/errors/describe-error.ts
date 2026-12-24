/**
 * @file Turns any error into the text and the exit code that the person sees.
 */

import { EXIT } from './exit.ts';
import { Problem } from './problem.ts';
import { UsageError } from './usage-error.ts';

/**
 * Turns an error into the text for stderr and the exit code.
 * @param error - The error that stopped the command.
 * @returns The lines to print, and the exit code.
 */
export function describeError(error: unknown): {
  text: string;
  exitCode: number;
} {
  if (error instanceof UsageError) {
    return {
      text: `famiglio: ${error.message}\n\n${error.usage}`,
      exitCode: EXIT.usage,
    };
  }

  if (error instanceof Problem) {
    return {
      text: `famiglio: ${error.message}\n  Why: ${error.why}\n  Next: ${error.next}\n`,
      exitCode: EXIT.problem,
    };
  }

  const message = error instanceof Error ? error.message : String(error);

  return {
    text:
      `famiglio: an unexpected error stopped the command: ${message}\n` +
      '  Next: report it at https://github.com/famiglio/famiglio/issues, with the command that you ran.\n',
    exitCode: EXIT.problem,
  };
}
