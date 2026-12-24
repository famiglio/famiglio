/**
 * @file The type of what a command can print.
 */

/**
 * The text output of one run.
 */
export interface Output {
  /**
   * Prints the header on stderr, so that stdout has only results.
   */
  header(): void;
  /**
   * Prints a result on stdout, as it is.
   */
  result(text: string): void;
  /**
   * Prints a step of the work on stderr.
   */
  step(text: string): void;
  /**
   * Prints that the work is done, on stdout.
   */
  done(text: string): void;
  /**
   * Prints a warning on stderr.
   */
  warn(text: string): void;
  /**
   * Prints an error on stderr.
   * @returns The exit code for the error.
   */
  error(error: unknown): number;
}
