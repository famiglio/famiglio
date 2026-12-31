/**
 * @file The check of the configurations of spellbook.
 */

import { SPELLBOOK_RECORD } from '../configs/spellbook-record.ts';
import { readRecord } from '../record/read-record.ts';
import { compareConfig } from './compare-config.ts';
import type { Finding } from './finding.ts';

/**
 * Compares the configuration files that famiglio wrote with the ones of the
 * installed packages.
 * @param project - The folder of the project.
 * @returns A finding for each file, or one when there is none.
 */
export async function checkConfigs(project: string): Promise<Finding[]> {
  const record = await readRecord(project, SPELLBOOK_RECORD);

  // The files that famiglio did not write belong to the project.
  if (record.size === 0) {
    return [
      {
        part: 'config',
        name: null,
        status: 'ok',
        message: 'There are no files of famiglio add config to check.',
        fix: null,
      },
    ];
  }

  return Promise.all(
    [...record].map(async ([path, recorded]) =>
      compareConfig(project, path, recorded),
    ),
  );
}
