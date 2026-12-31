/**
 * @file Writes the configuration files in a project, and records them.
 */

import { folderState } from '../files/folder-state.ts';
import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { writeText } from '../files/write-text.ts';
import { readRecord } from '../record/read-record.ts';
import { writeRecord } from '../record/write-record.ts';
import { hashText } from '../rede/hash-text.ts';
import type { ConfigFile } from './config-file.ts';
import type { ConfigResult } from './config-result.ts';
import { type ConfigName, CONFIGS } from './configs.ts';
import type { OriginalFile } from './original-file.ts';
import { readOriginal } from './read-original.ts';
import { SPELLBOOK_RECORD } from './spellbook-record.ts';

/**
 * Writes the files of the configurations. A second run changes nothing.
 * @param project - The folder of the project.
 * @param names - The configurations.
 * @param canReplace - Says if a file with another text can go.
 * @returns What happened to each file.
 */
export async function writeConfigs(
  project: string,
  names: readonly ConfigName[],
  canReplace: (original: OriginalFile) => Promise<boolean>,
): Promise<ConfigResult> {
  const record = await readRecord(project, SPELLBOOK_RECORD);
  const result: ConfigResult = {
    added: [],
    updated: [],
    unchanged: [],
    kept: [],
  };

  // 1. Read all the originals first: if one fails, no file has changed.
  const originals: (OriginalFile & ConfigFile)[] = [];

  for (const name of names) {
    const files: readonly ConfigFile[] = CONFIGS[name].files;

    for (const file of files) {
      const { onlyWith } = file;

      if (
        onlyWith === undefined ||
        (await folderState(resolveInside(project, onlyWith))) !== 'missing'
      ) {
        originals.push({
          ...file,
          ...(await readOriginal(project, name, file)),
        });
      }
    }
  }

  // 2. Write each file, unless it has the changes of somebody.
  for (const original of originals) {
    const { path, text, version, isStarter } = original;
    const target = resolveInside(project, path);
    const current = await readText(target);

    // The package does not have it, or the project already filled it in.
    if (text === undefined || (isStarter && current !== undefined)) {
      continue;
    }

    const sha256 = hashText(text);
    const currentHash = current === undefined ? undefined : hashText(current);

    if (currentHash === sha256) {
      result.unchanged.push(path);
    } else if (
      currentHash === undefined ||
      currentHash === record.get(path)?.sha256 ||
      (await canReplace(original))
    ) {
      await writeText(target, text);
      (current === undefined ? result.added : result.updated).push(path);
    } else {
      result.kept.push(path);
      continue;
    }

    if (!isStarter) {
      record.set(path, { version, sha256 });
    }
  }

  // 3. Record what the files have now.
  if (record.size > 0) {
    await writeRecord(project, SPELLBOOK_RECORD, record);
  }

  return result;
}
