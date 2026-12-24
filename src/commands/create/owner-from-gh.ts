/**
 * @file Finds the GitHub user of the person, with `gh`.
 */

import type { CommandContext } from '../../core/args/command-context.ts';
import { findProgram } from '../../core/process/find-program.ts';
import { run } from '../../core/process/run.ts';

/**
 * Asks `gh` who is logged in.
 * @param context - The environment and the folders of the programs.
 * @returns The GitHub user, or undefined when `gh` is missing, logged out or
 *   offline.
 */
export async function ownerFromGh(
  context: CommandContext,
): Promise<string | undefined> {
  if ((await findProgram('gh', context.settings.path)) === undefined) {
    return undefined;
  }

  const result = await run('gh', ['api', 'user', '--jq', '.login'], {
    env: context.env,
  });
  const login = result.stdout.trim();

  return login !== '' && result.code === 0 ? login : undefined;
}
