/**
 * @file The error for a wrong use of a command.
 */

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
