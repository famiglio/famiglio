/**
 * @file The type of a configuration file as its package has it.
 */

/**
 * A configuration file in the installed package.
 */
export interface OriginalFile {
  /**
   * The path of the file, inside the project.
   */
  path: string;
  /**
   * Its text in the package, or undefined when the package does not have it.
   */
  text: string | undefined;
  /**
   * Where the package has it on this computer.
   */
  source: string;
  /**
   * The version of the package.
   */
  version: string;
}
