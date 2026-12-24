/**
 * @file Says where Claude Code has the plugin of rede.
 */

import { homedir } from 'node:os';
import path from 'node:path';

import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { CLAUDE_SETTINGS } from './claude-settings.ts';
import { parseSettings } from './parse-settings.ts';
import { PLUGIN } from './plugin-names.ts';
import { settingsSection } from './settings-section.ts';

/**
 * Says where Claude Code has the plugin. The settings of the project win over
 * the ones of the person, as in Claude Code.
 * @param project - The folder of the project.
 * @param env - The environment, to find the settings of the person.
 * @returns Where it is on, or `off` or `missing`.
 */
export async function pluginState(
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<'project' | 'user' | 'off' | 'missing'> {
  // 1. The project decides first, also when it turns the plugin off.
  const shared = await readText(resolveInside(project, CLAUDE_SETTINGS));
  const inProject = settingsSection(parseSettings(shared), 'enabledPlugins')[
    PLUGIN
  ];

  if (typeof inProject === 'boolean') {
    return inProject ? 'project' : 'off';
  }

  // 2. Then the settings of the person count, for all their projects.
  const home =
    env['CLAUDE_CONFIG_DIR'] ?? path.join(env['HOME'] ?? homedir(), '.claude');
  const own = await readText(path.join(home, 'settings.json'));
  const forUser = settingsSection(
    parseSettings(own, path.join(home, 'settings.json')),
    'enabledPlugins',
  )[PLUGIN];

  if (typeof forUser === 'boolean') {
    return forUser ? 'user' : 'off';
  }

  return 'missing';
}
