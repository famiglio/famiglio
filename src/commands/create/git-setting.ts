/**
 * @file Reads one setting of Git.
 */

import type { CommandContext } from '../../core/args/command-context.ts';
import { run } from '../../core/process/run.ts';

/**
 * Reads a setting of Git, as a repository sees it.
 * @param key - The name of the setting, such as `user.name`.
 * @param folder - The folder of the repository.
 * @param context - The environment.
 * @returns The value, or undefined when it is not set.
 */
export async function gitSetting(
  key: string,
  folder: string,
  context: CommandContext,
): Promise<string | undefined> {
  const result = await run('git', ['config', '--get', key], {
    cwd: folder,
    env: context.env,
  });

  return result.stdout.trim() || undefined;
}
