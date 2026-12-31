/**
 * @file Finds the configuration that a file belongs to.
 */

import type { ConfigFile } from './config-file.ts';
import { CONFIG_NAMES, type ConfigName, CONFIGS } from './configs.ts';

/**
 * Finds the configuration that writes a file.
 * @param path - The path of the file, inside the project.
 * @returns The configuration and its file, or undefined when none writes it.
 */
export function findConfig(
  path: string,
): { name: ConfigName; file: ConfigFile } | undefined {
  for (const name of CONFIG_NAMES) {
    const files: readonly ConfigFile[] = CONFIGS[name].files;
    const file = files.find((known) => known.path === path);

    if (file !== undefined) {
      return { name, file };
    }
  }

  return undefined;
}
