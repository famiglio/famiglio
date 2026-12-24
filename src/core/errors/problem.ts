/**
 * @file The error for something that failed. It says what, why, and what to do
 *   next.
 */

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
 * A problem that the person can fix. It exits with 1.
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
