/**
 * @file What each part of `famiglio update` gets.
 */

/**
 * What each part of `famiglio update` gets.
 */
export interface UpdateRequest {
  /**
   * The folder of the project.
   */
  project: string;
  /**
   * The environment, for the programs.
   */
  env: NodeJS.ProcessEnv;
  /**
   * The value of `PATH`, to look for the programs.
   */
  searchPath: string;
  /**
   * True to only say what would change.
   */
  isDryRun: boolean;
  /**
   * True to replace what somebody edited.
   */
  shouldForce: boolean;
}
