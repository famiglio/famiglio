/**
 * @file What happened to the configuration files.
 */

/**
 * What happened to each file, by its path.
 */
export interface ConfigResult {
  /**
   * The new files.
   */
  added: string[];
  /**
   * The files that got the text of the package.
   */
  updated: string[];
  /**
   * The files that already had it.
   */
  unchanged: string[];
  /**
   * The files that have another text, and stay as they are.
   */
  kept: string[];
}
