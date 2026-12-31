/**
 * @file Writes what `doctor` found, for a person.
 */

import type { Finding } from '../../core/doctor/finding.ts';

/**
 * The titles of the parts, for a person.
 */
const TITLES: Record<Finding['part'], string> = {
  standards: 'Standards of rede',
  skills: 'Agent skills',
  config: 'Configurations of spellbook',
  plugin: 'Claude Code plugin',
  versions: 'Node.js and pnpm',
};

/**
 * Writes the result for a person: one line for what is well in each part, and
 * two for each problem.
 * @param findings - What the checks found.
 * @returns The text.
 */
export function reportFindings(findings: readonly Finding[]): string {
  const lines: string[] = [];

  for (const [part, title] of Object.entries(TITLES)) {
    // Take the findings of this part, and split the good ones from the others.
    const all = findings.filter((finding) => finding.part === part);
    const problems = all.filter((finding) => finding.status !== 'ok');
    const okCount = all.length - problems.length;

    lines.push(title);

    // What is well takes one line for the whole part.
    if (okCount > 0) {
      const [only] = all;

      lines.push(
        only !== undefined && all.length === 1
          ? `  ok: ${only.message}`
          : `  ok: ${okCount} up to date`,
      );
    }

    // Each problem has its own line, and one for the fix.
    for (const { name, status, message, fix } of problems) {
      lines.push(`  ${status}: ${name === null ? '' : `${name}. `}${message}`);

      if (fix !== null) {
        lines.push(`    Fix: ${fix}`);
      }
    }
  }

  // Finish with the total.
  const count = findings.filter((finding) => finding.status !== 'ok').length;

  lines.push(
    '',
    count === 0
      ? 'No problems.'
      : `${count} ${count === 1 ? 'problem' : 'problems'}.`,
    '',
  );

  return lines.join('\n');
}
