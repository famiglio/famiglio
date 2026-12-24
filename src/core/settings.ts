/**
 * @file The settings that come from the environment. They are read once, when
 *   the command starts, and the rest of the CLI gets them from here.
 */

/**
 * A stream that can be a terminal, such as `process.stdout`.
 */
export interface TerminalStream {
  /**
   * True when the stream is a terminal.
   */
  isTTY?: boolean;
}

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
   * True when a person can answer questions in a terminal.
   */
  interactive: boolean;
  /**
   * The folders to look for programs in, from `PATH`.
   */
  path: string;
}

/**
 * Decides if a stream shows colors. `FORCE_COLOR` turns them on, and
 * `NO_COLOR` off. Without either of them, only a terminal shows colors.
 * @param env - The environment variables.
 * @param stream - The stream to write to.
 * @returns True when the stream shows colors.
 */
function canShowColor(env: NodeJS.ProcessEnv, stream: TerminalStream): boolean {
  const force = env['FORCE_COLOR'];

  if (force !== undefined && force !== '') {
    return force !== '0' && force !== 'false';
  }

  if (env['NO_COLOR'] !== undefined && env['NO_COLOR'] !== '') {
    return false;
  }

  return stream.isTTY === true && env['TERM'] !== 'dumb';
}

/**
 * Reads the settings from the environment and the streams.
 * @param env - The environment variables, such as `process.env`.
 * @param streams - The standard streams of the process.
 * @param streams.stdin - The input, to know if a person can answer.
 * @param streams.stdout - The output of the results.
 * @param streams.stderr - The output of the errors and the questions.
 * @returns The settings, which do not change after this.
 */
export function readSettings(
  env: NodeJS.ProcessEnv,
  streams: {
    stdin: TerminalStream;
    stdout: TerminalStream;
    stderr: TerminalStream;
  },
): Readonly<Settings> {
  return Object.freeze({
    colorStdout: canShowColor(env, streams.stdout),
    colorStderr: canShowColor(env, streams.stderr),
    interactive: streams.stdin.isTTY === true && streams.stderr.isTTY === true,
    path: env['PATH'] ?? '',
  });
}
