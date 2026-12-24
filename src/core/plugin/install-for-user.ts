/**
 * @file Installs the plugin of rede for one person, in all their projects.
 */

import { runOrFail } from '../process/run-or-fail.ts';
import { REPOSITORY } from './plugin-names.ts';

/**
 * Installs the plugin for the person, with the command of the rede README.
 * @param cwd - The folder that the person is in.
 * @param env - The environment, for Claude Code.
 */
export async function installForUser(
  cwd: string,
  env: NodeJS.ProcessEnv,
): Promise<void> {
  await runOrFail(
    'claude',
    [
      'plugin',
      'install',
      'rede',
      '--marketplace',
      REPOSITORY,
      '--scope',
      'user',
    ],
    { cwd, env },
  );
}
