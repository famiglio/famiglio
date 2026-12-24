/**
 * @file Lists the standards in `AGENTS.md`, so that every agent finds them.
 */

import type { Standard } from '../rede/rede.ts';
import { insertSection } from './insert-section.ts';
import { LIST_LINE } from './list-line.ts';
import { STANDARDS_FOLDER } from './standards-paths.ts';

/**
 * Adds the standards to the list in `AGENTS.md`, or changes their version
 * there. The rest of the file stays as it is.
 * @param text - The text of the file, or an empty text for a new one.
 * @param standards - The standards to list.
 * @param version - The version of rede that they come from.
 * @returns The new text of the file.
 */
export function listInAgents(
  text: string,
  standards: readonly Standard[],
  version: string,
): string {
  // Keep the line endings of the file.
  const newLine = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.trimEnd().split(/\r?\n/);
  const missing: string[] = [];

  // Change the version of the standards that are in the list, and collect the
  // ones that are not.
  for (const { name, title } of standards) {
    const index = lines.findIndex((line) => LIST_LINE.exec(line)?.[1] === name);

    if (index === -1) {
      missing.push(
        `- [${title}](${STANDARDS_FOLDER}/${name}.md), from rede ${version}`,
      );
    } else {
      const line = (lines[index] ?? '').replace(/, from rede \S+$/, '');

      lines[index] = `${line}, from rede ${version}`;
    }
  }

  // Put the new ones after the last one of the list, or start a list.
  if (missing.length > 0) {
    const last = lines.findLastIndex((line) => LIST_LINE.test(line));

    if (last === -1) {
      insertSection(lines, missing);
    } else {
      lines.splice(last + 1, 0, ...missing);
    }
  }

  return `${lines.join(newLine)}${newLine}`;
}
