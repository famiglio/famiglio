/**
 * @file The type of what a command can print.
 */

/**
 * The work of a step. It can give the lines that a program prints, to show the
 * last one while the step runs.
 */
export type Work<T> = (onLine: (line: string) => void) => Promise<T>;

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
   * Does the work of a slow step. In a terminal, a spinner shows that it goes
   * on. In the end, there is the same line as with `step`.
   * @returns What the work gives back.
   */
  during<T>(text: string, work: Work<T>): Promise<T>;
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
