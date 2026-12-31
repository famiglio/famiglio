/**
 * @file The type of the settings of one run.
 */

/**
 * The settings of one run of `famiglio`.
 */
export interface Settings {
  /**
   * True when stdout can show colors.
   */
  colorStdout: boolean;
  /**
   * True when stderr can show colors.
   */
  colorStderr: boolean;
  /**
   * True when stderr can show text that moves, such as a spinner.
   */
  progress: boolean;
  /**
   * True when a person can answer questions in a terminal.
   */
  interactive: boolean;
  /**
   * The folders to look for programs in, from `PATH`.
   */
  path: string;
}
