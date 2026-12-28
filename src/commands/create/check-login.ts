/**
 * @file Checks that `gh` can use the GitHub account of the person.
 */

import type { CommandContext } from '../../core/args/command-context.ts';
import { Problem } from '../../core/errors/problem.ts';
import { run } from '../../core/process/run.ts';

/**
 * Checks that `gh` is logged in, with a real request to GitHub.
 * @param context - The environment.
 * @throws {Problem} When `gh` is logged out, or cannot reach GitHub.
 */
export async function checkLogin(context: CommandContext): Promise<void> {
  const result = await run('gh', ['api', 'user', '--jq', '.login'], {
    env: context.env,
  });

  if (result.code !== 0) {
    throw new Problem({
      what: 'gh cannot use your GitHub account.',
      why: result.stderr.trim() || 'gh printed no reason.',
      next: 'Run gh auth login, then run the command again. Or leave out --github.',
    });
  }
}
