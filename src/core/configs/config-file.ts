/**
 * @file The type of a file of a configuration.
 */

/**
 * A file that a configuration writes in the project.
 */
export interface ConfigFile {
  /**
   * The path of the file, inside the project.
   */
  path: string;
  /**
   * The path in the `assets/` folder of the package, when it is another one.
   */
  asset?: string;
  /**
   * True for a file that the project fills in, such as its list of words:
   * famiglio writes it only when it is missing, and then forgets it.
   */
  isStarter?: boolean;
  /**
   * The folder that the project must have for this file to make sense.
   */
  onlyWith?: string;
}
