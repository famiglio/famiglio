/**
 * @file Compares one configuration file with the one of its package.
 */

import { findConfig } from '../configs/find-config.ts';
import { readOriginal } from '../configs/read-original.ts';
import { SPELLBOOK_RECORD } from '../configs/spellbook-record.ts';
import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import type { Recorded } from '../record/recorded.ts';
import { hashText } from '../rede/hash-text.ts';
import type { Finding } from './finding.ts';

/**
 * Compares a file with its package, and with what famiglio wrote.
 * @param project - The folder of the project.
 * @param path - The path of the file, from the record.
 * @param recorded - What the record says about it.
 * @returns The finding, with the way to fix it.
 * @throws {Problem} When the package is not installed.
 */
export async function compareConfig(
  project: string,
  path: string,
  recorded: Recorded,
): Promise<Finding> {
  const base = { part: 'config', name: path } as const;
  const config = findConfig(path);
  const original =
    config && (await readOriginal(project, config.name, config.file));

  if (config === undefined || original?.text === undefined) {
    return {
      ...base,
      status: 'removed',
      message: 'spellbook does not have this file any more.',
      fix: `Remove its entry from ${SPELLBOOK_RECORD.file}, and the file if nothing uses it.`,
    };
  }

  const { text, version } = original;
  const current = await readText(resolveInside(project, path));

  if (current === undefined) {
    return {
      ...base,
      status: 'missing',
      message: 'The file is not there any more.',
      fix: 'famiglio update config',
    };
  }

  const currentHash = hashText(current);

  if (currentHash === hashText(text)) {
    return {
      ...base,
      status: 'ok',
      message: `It is the one of spellbook ${version}.`,
      fix: null,
    };
  }

  // The same text as famiglio wrote: nobody edited it, so it is only old.
  return currentHash === recorded.sha256
    ? {
        ...base,
        status: 'old',
        message: `It comes from spellbook ${recorded.version}, and the project has ${version}.`,
        fix: 'famiglio update config',
      }
    : {
        ...base,
        status: 'edited',
        message: 'Somebody edited this file.',
        fix: `See the difference with famiglio add config ${config.name}. Add --force to lose the changes.`,
      };
}
