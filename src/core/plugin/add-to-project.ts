/**
 * @file Adds the plugin of rede to the settings of a project, where everyone
 *   who works on it gets it.
 */

import { Problem } from '../errors/problem.ts';
import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { writeIfChanged } from '../files/write-if-changed.ts';
import { CLAUDE_SETTINGS } from './claude-settings.ts';
import { formatLike } from './format-like.ts';
import { isRedeMarketplace } from './is-rede-marketplace.ts';
import { parseSettings } from './parse-settings.ts';
import { MARKETPLACE, PLUGIN, REPOSITORY } from './plugin-names.ts';
import { settingsSection } from './settings-section.ts';

/**
 * Adds the marketplace and the plugin to the settings of a project. The other
 * settings stay as they are, and a second run changes nothing.
 * @param project - The folder of the project.
 * @returns What happened to the file.
 * @throws {Problem} When the settings are not what Claude Code can read, or
 *   the name of the marketplace belongs to another one.
 */
export async function addToProject(
  project: string,
): Promise<'changed' | 'same'> {
  // 1. Read the settings that are there.
  const file = resolveInside(project, CLAUDE_SETTINGS);
  const text = await readText(file);
  const settings = parseSettings(text);
  const marketplaces = settingsSection(settings, 'extraKnownMarketplaces');
  const plugins = settingsSection(settings, 'enabledPlugins');

  // 2. Do not replace a marketplace of somebody else with the same name.
  const known = marketplaces[MARKETPLACE];

  if (known !== undefined && !isRedeMarketplace(known)) {
    throw new Problem({
      what: `${CLAUDE_SETTINGS} has another marketplace with the name "${MARKETPLACE}".`,
      why: `famiglio needs the one of ${REPOSITORY}, and does not replace yours.`,
      next: 'Remove or rename that marketplace, then run the command again.',
    });
  }

  // Without a change, the file keeps also its spaces.
  if (known !== undefined && plugins[PLUGIN] === true) {
    return 'same';
  }

  // 3. Add our two entries, and keep everything else.
  const next = {
    ...settings,
    extraKnownMarketplaces: {
      ...marketplaces,
      [MARKETPLACE]: known ?? {
        source: { source: 'github', repo: REPOSITORY },
      },
    },
    enabledPlugins: { ...plugins, [PLUGIN]: true },
  };

  await writeIfChanged(file, text, formatLike(text, next));

  return 'changed';
}
