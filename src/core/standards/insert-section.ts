/**
 * @file Puts the first list of the standards in `AGENTS.md`.
 */

import { STANDARDS_FOLDER } from './standards-paths.ts';

/**
 * Puts the first list in the "Standards" section, or in a new section at the
 * end.
 * @param lines - The lines of the file, which change.
 * @param items - The lines of the list.
 */
export function insertSection(lines: string[], items: readonly string[]): void {
  // Look for a section that somebody wrote already.
  const heading = lines.findIndex((line) => /^## Standards\s*$/.test(line));

  if (heading === -1) {
    if (lines.length === 1 && lines[0] === '') {
      lines[0] = '# Instructions for AI agents';
    }

    lines.push(
      '',
      '## Standards',
      '',
      `Read the standard that covers your work. If \`${STANDARDS_FOLDER}/\` also has a \`<standard>.local.md\` file, read it too: it has the changes of this project, and wins.`,
      '',
      ...items,
    );

    return;
  }

  // The list goes at the end of that section, before the next heading.
  const next = lines.findIndex(
    (line, index) => index > heading && /^#{1,2} /.test(line),
  );
  let end = next === -1 ? lines.length : next;

  // Step back over the empty lines, which stay before the next heading.
  while (lines[end - 1]?.trim() === '') {
    end -= 1;
  }

  lines.splice(end, 0, '', ...items);
}
