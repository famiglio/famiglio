/**
 * @file Reads the record of the standards.
 */

import { Problem } from '../errors/problem.ts';
import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { isRecord } from '../json/is-record.ts';
import type { Recorded } from './recorded.ts';
import { REDE_RECORD } from './standards-paths.ts';

/**
 * Reads the record of the standards.
 * @param project - The folder of the project.
 * @returns What it says, by name. It is empty without a record.
 * @throws {Problem} When the record is not one of famiglio.
 */
export async function readRecord(
  project: string,
): Promise<Map<string, Recorded>> {
  const text = await readText(resolveInside(project, REDE_RECORD));
  const record = new Map<string, Recorded>();

  // A project without a record is normal: it has no standards yet.
  if (text === undefined) {
    return record;
  }

  // A wrong record must stop the command. If it counted as empty, every copy
  // would look edited.
  try {
    const data: unknown = JSON.parse(text);

    if (
      !isRecord(data) ||
      data['version'] !== 1 ||
      !isRecord(data['standards'])
    ) {
      throw new Error('It has another format.');
    }

    const entries = Object.entries(data['standards']);

    for (const [name, entry] of entries) {
      const { version, sha256 } = isRecord(entry) ? entry : {};

      if (typeof version !== 'string' || typeof sha256 !== 'string') {
        throw new TypeError(`The entry of ${name} is wrong.`);
      }

      record.set(name, { version, sha256 });
    }
  } catch (error) {
    throw new Problem({
      what: `famiglio cannot read ${REDE_RECORD}.`,
      why: error instanceof Error ? error.message : String(error),
      next: 'Update famiglio, or restore the file from Git.',
      cause: error,
    });
  }

  return record;
}
