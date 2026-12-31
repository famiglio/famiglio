/**
 * @file Writes the standards in a project: the copies, their list in
 *   `AGENTS.md`, and the record. It never touches the `*.local.md` files, which
 *   belong to the project.
 */

import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { writeIfChanged } from '../files/write-if-changed.ts';
import { writeText } from '../files/write-text.ts';
import { readRecord } from '../record/read-record.ts';
import { writeRecord } from '../record/write-record.ts';
import { hashText } from '../rede/hash-text.ts';
import type { Rede, Standard } from '../rede/rede.ts';
import { updateTemplateRecord } from '../template/update-template-record.ts';
import type { AddResult } from './add-result.ts';
import { listInAgents } from './list-in-agents.ts';
import { missingLinks } from './missing-links.ts';
import { REDE_RECORD, STANDARDS_FOLDER } from './standards-paths.ts';

/**
 * Writes the chosen standards in a project. A second run with the same version
 * changes no file.
 * @param project - The folder of the project.
 * @param rede - The version of rede, with all its standards.
 * @param chosen - The standards to write.
 * @param shouldForce - True to replace the copies that somebody edited.
 * @returns What happened to each standard.
 */
export async function addStandards(
  project: string,
  rede: Rede,
  chosen: readonly Standard[],
  shouldForce: boolean,
): Promise<AddResult> {
  // 1. Read what famiglio wrote before, to tell an old copy from an edited one.
  const record = await readRecord(project, REDE_RECORD);
  const result: AddResult = {
    added: [],
    updated: [],
    unchanged: [],
    kept: [],
    missingLinks: [],
  };
  const written: Standard[] = [];

  for (const standard of chosen) {
    // 2. Compare the copy in the project with the new one.
    const { name, text, sha256 } = standard;
    const file = resolveInside(project, `${STANDARDS_FOLDER}/${name}.md`);
    const current = await readText(file);
    const currentHash = current === undefined ? undefined : hashText(current);

    // Replace a copy only when it is missing, when nobody edited it, or when
    // the person asked for it.
    if (currentHash === sha256) {
      result.unchanged.push(name);
    } else if (
      shouldForce ||
      currentHash === undefined ||
      currentHash === record.get(name)?.sha256
    ) {
      await writeText(file, text);
      (current === undefined ? result.added : result.updated).push(name);
    } else {
      result.kept.push(name);
      continue;
    }

    // The copy now has the text of this version.
    record.set(name, { version: rede.version, sha256 });
    written.push(standard);
  }

  // 3. List the copies in AGENTS.md, and write the record.
  if (written.length > 0) {
    const agents = resolveInside(project, 'AGENTS.md');
    const text = await readText(agents);

    const listed = listInAgents(text ?? '', written, rede.version);

    await writeIfChanged(agents, text, listed);
    await updateTemplateRecord(project, 'AGENTS.md', text ?? '', listed);
    await writeRecord(project, REDE_RECORD, record);
  }

  // 4. The copies can link to standards that the project does not have.
  result.missingLinks = await missingLinks(project, rede, written);

  return result;
}
