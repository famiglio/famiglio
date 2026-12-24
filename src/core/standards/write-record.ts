/**
 * @file Writes the record of the standards.
 */

import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { writeIfChanged } from '../files/write-if-changed.ts';
import type { Recorded } from './recorded.ts';
import { REDE_RECORD } from './standards-paths.ts';

/**
 * Writes the record of the standards, in the order of their names.
 * @param project - The folder of the project.
 * @param record - What to write.
 */
export async function writeRecord(
  project: string,
  record: ReadonlyMap<string, Recorded>,
): Promise<void> {
  const file = resolveInside(project, REDE_RECORD);

  // A fixed order gives small diffs in Git.
  const entries = [...record].toSorted(([a], [b]) => a.localeCompare(b));
  const data = { version: 1, standards: Object.fromEntries(entries) };

  await writeIfChanged(
    file,
    await readText(file),
    `${JSON.stringify(data, undefined, 2)}\n`,
  );
}
