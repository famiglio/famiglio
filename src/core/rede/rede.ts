/**
 * @file The types of rede and of its standards.
 */

/**
 * One standard of rede, with its text.
 */
export interface Standard {
  /**
   * The name, such as `git-commits`, which is also the name of its file.
   */
  name: string;
  /**
   * The title, such as "Git commits".
   */
  title: string;
  /**
   * The kinds of project that need it, such as `node`, or `all`.
   */
  appliesTo: string[];
  /**
   * The SHA-256 of the text.
   */
  sha256: string;
  /**
   * The text of the file, with LF line endings.
   */
  text: string;
}

/**
 * The standards of one version of rede.
 */
export interface Rede {
  /**
   * The version, such as `0.37.0`.
   */
  version: string;
  /**
   * The standards, in the order of their names.
   */
  standards: Standard[];
}
