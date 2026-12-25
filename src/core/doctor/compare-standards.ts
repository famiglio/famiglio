/**
 * @file Compares all the standards of a project with one version of rede.
 */

import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import type { Rede } from '../rede/rede.ts';
import { readRecord } from '../standards/read-record.ts';
import { STANDARDS_FOLDER } from '../standards/standards-paths.ts';
import { describeStandard } from './describe-standard.ts';
import type { Finding } from './finding.ts';

/**
 * Compares each copy with the one of rede, and with what famiglio wrote.
 * @param project - The folder of the project.
 * @param names - The standards of the project.
 * @param rede - The version to compare with.
 * @returns A finding for each standard. The pages of the project itself have
 *   none.
 */
export async function compareStandards(
  project: string,
  names: readonly string[],
  rede: Rede,
): Promise<Finding[]> {
  const record = await readRecord(project);
  const newest = new Map(rede.standards.map((entry) => [entry.name, entry]));
  const findings: Finding[] = [];

  for (const name of names) {
    const file = resolveInside(project, `${STANDARDS_FOLDER}/${name}.md`);
    const finding = describeStandard({
      name,
      text: await readText(file),
      recorded: record.get(name),
      newest: newest.get(name),
      redeVersion: rede.version,
    });

    if (finding !== undefined) {
      findings.push(finding);
    }
  }

  return findings;
}
