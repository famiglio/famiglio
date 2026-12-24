/**
 * @file What the record says about one standard. It tells an old copy from one
 *   that somebody edited.
 */

/**
 * What the record says about one standard.
 */
export interface Recorded {
  /**
   * The version of rede that the copy comes from.
   */
  version: string;
  /**
   * The hash of the copy, as famiglio wrote it.
   */
  sha256: string;
}
