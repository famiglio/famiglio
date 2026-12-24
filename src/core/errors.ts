/**
 * @file The errors of the CLI and their exit codes. A problem says what
 *   failed, why, and what to do next, and exits with 1. A wrong use of the
 *   command exits with 2.
 */

/**
 * The exit codes of `famiglio`.
 */
export const EXIT = {
  /**
   * Everything worked.
   */
  ok: 0,
  /**
   * A problem: something failed, or `doctor` found something to fix.
   */
  problem: 1,
  /**
   * A wrong use of the command, such as an unknown option.
   */
  usage: 2,
} as const;

/**
 * The parts of a problem, as the person reads them.
 */
export interface ProblemDetails {
  /**
   * What failed, in one short sentence.
   */
  what: string;
  /**
   * Why it failed.
   */
  why: string;
  /**
   * What to do next.
   */
  next: string;
  /**
   * The error that caused it, if any.
   */
  cause?: unknown;
}

/**
 * * A problem that the person can fix. It exits with 1.
 */
export class Problem extends Error {
  /**
   * Why it failed.
   */
  readonly why: string;
  /**
   * What to do next.
   */
  readonly next: string;

  /**
   * Makes a problem.
   * @param details - What failed, why, and what to do next.
   */
  constructor(details: ProblemDetails) {
    super(details.what, { cause: details.cause });
    this.name = 'Problem';
    this.why = details.why;
    this.next = details.next;
  }
}

/**
 * A wrong use of the command, such as an unknown command or option, or a
 * missing option without a terminal. It exits with 2, after the usage.
 */
export class UsageError extends Error {
  /**
   * The usage of the command that was used in a wrong way.
   */
  readonly usage: string;

  /**
   * Makes a usage error.
   * @param message - What is wrong in the command line.
   * @param usage - The usage of the command, to print after the message.
   */
  constructor(message: string, usage: string) {
    super(message);
    this.name = 'UsageError';
    this.usage = usage;
  }
}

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
