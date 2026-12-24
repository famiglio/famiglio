/**
 * @file The type of a stream that can be a terminal.
 */

/**
 * A stream that can be a terminal, such as `process.stdout`.
 */
export interface TerminalStream {
  /**
   * True when the stream is a terminal.
   */
  isTTY?: boolean;
}
