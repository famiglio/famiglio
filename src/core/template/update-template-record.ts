/**
 * @file Keeps the record right when famiglio itself changes a file of a
 *   template.
 */

import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { writeText } from '../files/write-text.ts';
import { hashFileText } from './hash-file-text.ts';
import { RECORD_FILE } from './record-file.ts';

/**
 * Updates the hash of a file that famiglio itself changed after it wrote the
 * template, such as `AGENTS.md` with its list of standards. A file that somebody
 * edited keeps the old hashFileText, so that it still counts as edited.
 * @param project - The folder of the project.
 * @param file - The path of the file, inside the project.
 * @param before - Its text before the change.
 * @param after - Its text after the change.
 */
export async function updateTemplateRecord(
  project: string,
  file: string,
  before: string,
  after: string,
): Promise<void> {
  const recordFile = resolveInside(project, RECORD_FILE);
  const text = await readText(recordFile);

  // Replace the hash only when the record has the one from before our change.
  const oldHash = `"${file}": "${hashFileText(before)}"`;

  if (text?.includes(oldHash) === true) {
    await writeText(
      recordFile,
      text.split(oldHash).join(`"${file}": "${hashFileText(after)}"`),
    );
  }
}
