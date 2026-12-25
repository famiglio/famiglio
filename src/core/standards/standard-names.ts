/**
 * @file Finds which standards a project has.
 */

import { listStandards } from './list-standards.ts';
import { readRecord } from './read-record.ts';

/**
 * Collects the standards of the project: the ones in the record, which can have
 * lost their file, and the files, which can be missing in the record.
 * @param project - The folder of the project.
 * @returns The names, in order.
 */
export async function standardNames(project: string): Promise<string[]> {
  const record = await readRecord(project);
  const files = await listStandards(project);

  return [...new Set([...record.keys(), ...files])].toSorted((a, b) =>
    a.localeCompare(b),
  );
}
