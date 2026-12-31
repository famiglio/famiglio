/**
 * @file `famiglio update config`: the configuration files that famiglio wrote.
 *   Their text comes from the installed packages, so it needs no network.
 */

import { findConfig } from '../../core/configs/find-config.ts';
import { readOriginal } from '../../core/configs/read-original.ts';
import { SPELLBOOK_RECORD } from '../../core/configs/spellbook-record.ts';
import { checkConfigs } from '../../core/doctor/check-configs.ts';
import { resolveInside } from '../../core/files/resolve-inside.ts';
import { writeText } from '../../core/files/write-text.ts';
import { readRecord } from '../../core/record/read-record.ts';
import { writeRecord } from '../../core/record/write-record.ts';
import { hashText } from '../../core/rede/hash-text.ts';
import type { PartResult } from './part-result.ts';
import { splitFindings } from './split-findings.ts';
import type { UpdateRequest } from './update-request.ts';

/**
 * Updates the configuration files of the record, and puts back the missing ones.
 * @param request - The project and the options.
 * @returns What it did, or undefined when famiglio wrote no configuration.
 */
export async function updateConfigPart(
  request: UpdateRequest,
): Promise<PartResult | undefined> {
  const { project, isDryRun, shouldForce } = request;
  const record = await readRecord(project, SPELLBOOK_RECORD);

  if (record.size === 0) {
    return undefined;
  }

  // 1. Decide what to change. The record says that a missing file was there.
  const result = splitFindings(await checkConfigs(project), shouldForce, true);

  if (isDryRun || result.changed.length === 0) {
    return result;
  }

  // 2. Write only these files: the others of the configuration stay.
  for (const { name: path } of result.changed) {
    const config = path === null ? undefined : findConfig(path);

    if (path === null || config === undefined) {
      continue;
    }

    const { text, version } = await readOriginal(
      project,
      config.name,
      config.file,
    );

    if (text === undefined) {
      continue;
    }

    await writeText(resolveInside(project, path), text);
    record.set(path, { version, sha256: hashText(text) });
  }

  await writeRecord(project, SPELLBOOK_RECORD, record);

  return result;
}
