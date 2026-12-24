/**
 * @file The check of the plugin of rede for Claude Code.
 */

import { pluginState } from '../plugin/plugin-state.ts';
import type { Finding } from './finding.ts';

/**
 * Looks for the plugin of rede in the settings of Claude Code.
 * @param project - The folder of the project.
 * @param env - The environment, to find the settings of the person.
 * @returns One finding.
 */
export async function checkPlugin(
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Finding[]> {
  const state = await pluginState(project, env);
  const messages = {
    project: 'Claude Code has the plugin of rede in this project.',
    user: 'You have the plugin of rede in all your projects.',
    off: 'The plugin of rede is turned off.',
    missing: 'Claude Code does not have the plugin of rede.',
  };
  const isOk = state === 'project' || state === 'user';

  return [
    {
      part: 'plugin',
      name: 'rede',
      status: isOk ? 'ok' : state,
      message: messages[state],
      fix: isOk ? null : 'famiglio add plugin',
    },
  ];
}
