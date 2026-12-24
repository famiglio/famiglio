/**
 * @file Starts another program. It gets a list of arguments, never a shell
 *   string, and `cross-spawn` finds the `.cmd` files of Windows.
 */

import { spawn } from 'cross-spawn';

import { Problem } from '../errors/problem.ts';
import { type Program, PROGRAMS } from './programs.ts';

/**
 * The result of a program that ran to its end.
 */
export interface RunResult {
  /**
   * The exit code, or null when a signal stopped it.
   */
  code: number | null;
  /**
   * What it printed on stdout.
   */
  stdout: string;
  /**
   * What it printed on stderr.
   */
  stderr: string;
}

/**
 * How to run a program.
 */
export interface RunOptions {
  /**
   * The folder to run it in.
   */
  cwd?: string;
  /**
   * The environment variables. Without them, it gets the ones of famiglio.
   */
  env?: NodeJS.ProcessEnv;
}

/**
 * Runs a program to its end, and keeps what it prints.
 * @param program - The program to start.
 * @param args - Its arguments, one item each: no shell reads them.
 * @param options - The folder and the environment.
 * @returns The exit code and the output.
 * @throws {Problem} When the program cannot start.
 */
export async function run(
  program: Program,
  args: readonly string[],
  options: RunOptions = {},
): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    // Start the program without a shell, so that no argument becomes a command.
    // It gets no input: it must never wait for an answer.
    const child = spawn(program, [...args], {
      cwd: options.cwd,
      env: options.env,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    // Collect what it prints.
    let stdout = '';
    let stderr = '';

    child.stdout?.setEncoding('utf8').on('data', (chunk: string) => {
      stdout += chunk;
    });
    child.stderr?.setEncoding('utf8').on('data', (chunk: string) => {
      stderr += chunk;
    });

    // The program did not start, for example because it is not installed.
    child.on('error', (error) => {
      reject(
        new Problem({
          what: `${program} could not start.`,
          why: error.message,
          next: `Check that ${program} is installed: ${PROGRAMS[program]}.`,
          cause: error,
        }),
      );
    });

    // It ended: the caller decides what the exit code means.
    child.on('close', (code) => {
      resolve({ code, stdout, stderr });
    });
  });
}
