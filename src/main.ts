/**
 * @file Runs one command line, and gives back its exit code. The streams and
 *   the environment come from outside, so that the tests can run it in the
 *   same process.
 */

import { readFileSync } from 'node:fs';
import type { Readable } from 'node:stream';

import { COMMANDS } from './commands/index.ts';
import { type Command, parseCommandLine } from './core/args.ts';
import { EXIT } from './core/errors.ts';
import { createOutput, type TextStream } from './core/output.ts';
import { readSettings, type TerminalStream } from './core/settings.ts';

/**
 * The streams and the environment of one run.
 */
export interface MainIo {
  /**
   * The input of the answers.
   */
  stdin: Readable & TerminalStream;
  /**
   * The output of the results.
   */
  stdout: TextStream & TerminalStream;
  /**
   * The output of the progress, the questions and the errors.
   */
  stderr: TextStream & TerminalStream;
  /**
   * The environment variables.
   */
  env: NodeJS.ProcessEnv;
  /**
   * The folder that the person runs the command in.
   */
  cwd: string;
}

/**
 * Reads the version of the package, from the `package.json` next to `src/`
 * or `dist/`.
 * @returns The version, such as `1.2.0`.
 */
function readVersion(): string {
  const file = new URL('../package.json', import.meta.url);
  // The file is the package.json of famiglio, so it has a version.
  const manifest = JSON.parse(readFileSync(file, 'utf8')) as {
    version: string;
  };

  return manifest.version;
}

/**
 * Runs one command line.
 * @param argv - The arguments after `famiglio`.
 * @param io - The streams and the environment.
 * @param commands - The commands, which the tests can replace.
 * @returns The exit code.
 */
export async function main(
  argv: readonly string[],
  io: MainIo,
  commands: readonly Command[] = COMMANDS,
): Promise<number> {
  const settings = readSettings(io.env, io);
  const output = createOutput(io, settings);

  try {
    const request = parseCommandLine(argv, commands);

    if (request.kind !== 'version' && io.stderr.isTTY === true) {
      output.header();
    }

    if (request.kind === 'help') {
      output.result(request.text);

      return EXIT.ok;
    }

    if (request.kind === 'version') {
      output.result(readVersion());

      return EXIT.ok;
    }

    return await request.command.run(request.input, {
      cwd: io.cwd,
      env: io.env,
      settings,
      output,
      stdin: io.stdin,
      stderr: io.stderr,
    });
  } catch (error) {
    return output.error(error);
  }
}
