/**
 * @file The check of the standards of rede.
 */

import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { downloadRede } from '../rede/download-rede.ts';
import { listStandards } from '../standards/list-standards.ts';
import { readRecord } from '../standards/read-record.ts';
import { STANDARDS_FOLDER } from '../standards/standards-paths.ts';
import { describeStandard } from './describe-standard.ts';
import type { Finding } from './finding.ts';

/**
 * Compares the copies of the standards with the latest rede.
 * @param project - The folder of the project.
 * @param env - The environment, for Git.
 * @returns A finding for each standard of the project.
 */
export async function checkStandards(
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Finding[]> {
  // 1. Collect the standards of the project: the ones in the record, which can
  // have lost their file, and the files, which can be missing in the record.
  const record = await readRecord(project);
  const installed = await listStandards(project);
  const names = [...new Set([...record.keys(), ...installed])].toSorted(
    (a, b) => a.localeCompare(b),
  );

  if (names.length === 0) {
    return [
      {
        part: 'standards',
        name: null,
        status: 'missing',
        message: 'The project has no standards of rede.',
        fix: 'famiglio add standards --for all',
      },
    ];
  }

  // 2. Get the latest ones, to compare.
  const rede = await downloadRede(env);
  const latest = new Map(rede.standards.map((entry) => [entry.name, entry]));
  const findings: Finding[] = [];

  // 3. Compare each copy with the latest one, and with what famiglio wrote.
  for (const name of names) {
    const file = resolveInside(project, `${STANDARDS_FOLDER}/${name}.md`);
    const finding = describeStandard({
      name,
      text: await readText(file),
      recorded: record.get(name),
      newest: latest.get(name),
      redeVersion: rede.version,
    });

    if (finding !== undefined) {
      findings.push(finding);
    }
  }

  return findings;
}
