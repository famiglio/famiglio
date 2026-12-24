/**
 * @file The type of a stream that famiglio writes text to.
 */

/**
 * A stream that the CLI writes text to, such as `process.stdout`.
 */
export interface TextStream {
  /**
   * Writes text to the stream.
   */
  write(text: string): unknown;
}
