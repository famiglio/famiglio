/**
 * @file Runs one command line, and gives back its exit code. The streams and
 *   the environment come from outside, so that the tests can run it in the same
 *   process.
 */

import { COMMANDS } from './commands/commands.ts';
import type { Command } from './core/args/command.ts';
import { parseCommandLine } from './core/args/parse-command-line.ts';
import { EXIT } from './core/errors/exit.ts';
import { createOutput } from './core/output/create-output.ts';
import { readSettings } from './core/settings/read-settings.ts';
import type { MainIo } from './main-io.ts';
import { readVersion } from './read-version.ts';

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
  // Read the environment once: everything after this uses the settings.
  const settings = readSettings(io.env, io);
  const output = createOutput(io, settings);

  try {
    // Understand what the person asked for.
    const request = parseCommandLine(argv, commands);

    // Greet a person, but not a script, and not next to a version number.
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

    // Give the command all that it needs from the process.
    return await request.command.run(request.input, {
      cwd: io.cwd,
      env: io.env,
      settings,
      output,
      stdin: io.stdin,
      stderr: io.stderr,
    });
  } catch (error) {
    // Print any error in the same way, and turn it into an exit code.
    return output.error(error);
  }
}
