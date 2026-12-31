/**
 * @file What a record says about one copy. It tells an old copy from one
 *   that somebody edited.
 */

/**
 * What a record says about one copy.
 */
export interface Recorded {
  /**
   * The version of the package that the copy comes from.
   */
  version: string;
  /**
   * The hash of the copy, as famiglio wrote it.
   */
  sha256: string;
}
