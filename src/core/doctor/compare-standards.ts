/**
 * @file Compares all the standards of a project with one version of rede.
 */

import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { readRecord } from '../record/read-record.ts';
import { hashText } from '../rede/hash-text.ts';
import type { Rede } from '../rede/rede.ts';
import { originalCopies } from '../standards/original-copies.ts';
import { REDE_RECORD, STANDARDS_FOLDER } from '../standards/standards-paths.ts';
import { describeStandard } from './describe-standard.ts';
import type { Finding } from './finding.ts';

/**
 * Compares each copy with the one of rede, and with the text that it had at the
 * start.
 * @param project - The folder of the project.
 * @param names - The standards of the project.
 * @param rede - The version to compare with.
 * @param env - The environment, for Git.
 * @returns A finding for each standard. The pages of the project itself have
 *   none.
 */
export async function compareStandards(
  project: string,
  names: readonly string[],
  rede: Rede,
  env: NodeJS.ProcessEnv,
): Promise<Finding[]> {
  // 1. Read the copies, and what famiglio wrote.
  const record = await readRecord(project, REDE_RECORD);
  const newest = new Map(rede.standards.map((entry) => [entry.name, entry]));
  const texts = new Map<string, string | undefined>();

  for (const name of names) {
    const file = resolveInside(project, `${STANDARDS_FOLDER}/${name}.md`);

    texts.set(name, await readText(file));
  }

  // 2. For a copy that is not in the record, find the original. The ones that
  // are already the latest do not need it.
  const unknown = names.filter((name) => {
    const text = texts.get(name);

    return (
      !record.has(name) &&
      text !== undefined &&
      hashText(text) !== newest.get(name)?.sha256
    );
  });
  const originals = await originalCopies(project, unknown, env);

  // 3. Describe each one.
  return names.flatMap(
    (name) =>
      describeStandard({
        name,
        text: texts.get(name),
        recorded: record.get(name) ?? originals.get(name),
        newest: newest.get(name),
        redeVersion: rede.version,
      }) ?? [],
  );
}
