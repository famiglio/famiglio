/**
 * @file The exit codes of famiglio.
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
