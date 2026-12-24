/**
 * @file Finds the project that a command works on.
 */

import type { CommandContext } from '../args/command-context.ts';
import { Problem } from '../errors/problem.ts';
import { run } from '../process/run.ts';

/**
 * Finds the main folder of the project.
 * @param context - The folder that the person is in, and the environment.
 * @returns The absolute path of the main folder of the Git repository.
 * @throws {Problem} Outside a Git repository.
 */
export async function projectFolder(context: CommandContext): Promise<string> {
  const result = await run('git', ['rev-parse', '--show-toplevel'], {
    cwd: context.cwd,
    env: context.env,
  });
  const folder = result.stdout.trim();

  if (folder === '' || result.code !== 0) {
    throw new Problem({
      what: `${context.cwd} is not in a Git repository.`,
      why: 'famiglio works only on a project in Git, where you can see and undo each change.',
      next: 'Go to the folder of the project, or run git init in it.',
    });
  }

  return folder;
}
