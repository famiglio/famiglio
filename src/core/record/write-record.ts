/**
 * @file Writes a record of famiglio.
 */

import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { writeIfChanged } from '../files/write-if-changed.ts';
import type { RecordKind } from './record-kind.ts';
import type { Recorded } from './recorded.ts';

/**
 * Writes a record of famiglio, in the order of their names.
 * @param project - The folder of the project.
 * @param kind - Which record.
 * @param record - What to write.
 */
export async function writeRecord(
  project: string,
  kind: RecordKind,
  record: ReadonlyMap<string, Recorded>,
): Promise<void> {
  const file = resolveInside(project, kind.file);

  // A fixed order gives small diffs in Git.
  const entries = [...record].toSorted(([a], [b]) => a.localeCompare(b));
  const data = { version: 1, [kind.key]: Object.fromEntries(entries) };

  await writeIfChanged(
    file,
    await readText(file),
    `${JSON.stringify(data, undefined, 2)}\n`,
  );
}
