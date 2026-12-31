/**
 * @file Finds other files that configure the same tools.
 */

import { readdir } from 'node:fs/promises';

import type { Config, ConfigName } from './configs.ts';
import { CONFIGS } from './configs.ts';

/**
 * Finds the files in the main folder that configure a tool too, such as
 * `eslint.config.js` next to `eslint.config.mjs`. The tool reads only one.
 * @param project - The folder of the project.
 * @param names - The configurations.
 * @returns The names of the files.
 */
export async function findRivals(
  project: string,
  names: readonly ConfigName[],
): Promise<string[]> {
  const entries = await readdir(project);

  return names.flatMap((name) => {
    const { rivals, files }: Config = CONFIGS[name];

    return entries.filter(
      (entry) =>
        rivals?.test(entry) === true &&
        files.every((file) => file.path !== entry),
    );
  });
}
