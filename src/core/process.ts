/**
 * @file Starts other programs. Each one gets a list of arguments, never a
 *   shell string, and `cross-spawn` finds the `.cmd` files of Windows. Before
 *   the work starts, a command checks that the programs it needs exist.
 */

import { constants } from 'node:fs';
import { access } from 'node:fs/promises';
import path from 'node:path';

import { spawn } from 'cross-spawn';

import { Problem } from './errors.ts';

/**
 * The programs that `famiglio` can start, and where to get them.
 */
export const PROGRAMS = {
  claude: 'https://code.claude.com/docs/en/setup',
  cargo: 'https://www.rust-lang.org/tools/install',
  gh: 'https://cli.github.com',
  git: 'https://git-scm.com/downloads',
  go: 'https://go.dev/doc/install',
  node: 'https://nodejs.org/en/download',
  npx: 'https://nodejs.org/en/download',
  pnpm: 'https://pnpm.io/installation',
  uv: 'https://docs.astral.sh/uv/getting-started/installation/',
} as const;

/**
 * The name of a program that `famiglio` can start.
 */
export type Program = keyof typeof PROGRAMS;

/**
 * A program that a command needs, and why.
 */
export interface Need {
  /**
   * The name of the program, such as `git`.
   */
  program: Program;
  /**
   * Why the command needs it, such as "to make the first commit".
   */
  why: string;
}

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
 * Finds a program in the folders of `PATH`.
 * @param name - The name of the program, such as `git`.
 * @param searchPath - The value of `PATH`.
 * @param platform - The operating system, to add the extensions of Windows.
 * @returns The full path of the program, or undefined when it is missing.
 */
export async function findProgram(
  name: string,
  searchPath: string,
  platform: NodeJS.Platform = process.platform,
): Promise<string | undefined> {
  const extensions = platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : [''];

  for (const folder of searchPath.split(path.delimiter)) {
    if (folder === '') {
      continue;
    }

    for (const extension of extensions) {
      const file = path.join(folder, name + extension);

      try {
        await access(
          file,
          platform === 'win32' ? constants.F_OK : constants.X_OK,
        );

        return file;
      } catch {
        // Not in this folder: try the next one.
      }
    }
  }

  return undefined;
}

/**
 * Checks that the programs exist, before the work starts. It names each
 * missing one in the same error, with the reason and where to get it.
 * @param needs - The programs that the command needs, and why.
 * @param searchPath - The value of `PATH`.
 * @throws {Problem} When a program is missing.
 */
export async function checkPrograms(
  needs: readonly Need[],
  searchPath: string,
): Promise<void> {
  const missing: Need[] = [];

  for (const need of needs) {
    if ((await findProgram(need.program, searchPath)) === undefined) {
      missing.push(need);
    }
  }

  if (missing.length === 0) {
    return;
  }

  const names = missing.map((need) => need.program).join(', ');

  throw new Problem({
    what: `${names} ${missing.length === 1 ? 'is' : 'are'} missing.`,
    why: missing
      .map((need) => `famiglio needs ${need.program} ${need.why}.`)
      .join(' '),
    next: `Install ${missing
      .map((need) => `${need.program} from ${PROGRAMS[need.program]}`)
      .join(', and ')}, then run the command again.`,
  });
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
    const child = spawn(program, [...args], {
      cwd: options.cwd,
      env: options.env,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';

    child.stdout?.setEncoding('utf8').on('data', (chunk: string) => {
      stdout += chunk;
    });
    child.stderr?.setEncoding('utf8').on('data', (chunk: string) => {
      stderr += chunk;
    });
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
    child.on('close', (code) => {
      resolve({ code, stdout, stderr });
    });
  });
}

/**
 * Runs a program, and fails when it does not exit with 0.
 * @param program - The program to start.
 * @param args - Its arguments, one item each: no shell reads them.
 * @param options - The folder and the environment.
 * @returns What the program printed on stdout.
 * @throws {Problem} When the program cannot start, or exits with an error.
 */
export async function runOrFail(
  program: Program,
  args: readonly string[],
  options: RunOptions = {},
): Promise<string> {
  const result = await run(program, args, options);

  if (result.code === 0) {
    return result.stdout;
  }

  const output = result.stderr.trim() || result.stdout.trim();

  throw new Problem({
    what: `${program} ${args.join(' ')} failed with exit code ${String(result.code)}.`,
    why: output === '' ? `${program} printed no reason.` : output,
    next: 'Fix what it says, then run the command again.',
  });
}
