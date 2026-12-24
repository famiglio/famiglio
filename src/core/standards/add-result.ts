/**
 * @file The type of what happened when the standards were added.
 */

/**
 * What happened to each standard, by name.
 */
export interface AddResult {
  /**
   * The new copies.
   */
  added: string[];
  /**
   * The copies that had another text.
   */
  updated: string[];
  /**
   * The copies that were the same.
   */
  unchanged: string[];
  /**
   * The copies that somebody edited, which stay as they are.
   */
  kept: string[];
  /**
   * The standards that the copies link to, and that the project does not have.
   */
  missingLinks: string[];
}
