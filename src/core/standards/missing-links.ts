/**
 * @file Finds the links between the standards that lead nowhere.
 */

import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import type { Rede, Standard } from '../rede/rede.ts';
import { STANDARDS_FOLDER } from './standards-paths.ts';

const LINK = /\]\(([a-z0-9-]+)\.md(?:#[^)]*)?\)/g;

/**
 * Finds the links that lead to a standard that the project does not have.
 * @param project - The folder of the project.
 * @param rede - The version of rede, to know which names are standards.
 * @param standards - The copies to look in.
 * @returns The names, in the order of the alphabet.
 */
export async function missingLinks(
  project: string,
  rede: Rede,
  standards: readonly Standard[],
): Promise<string[]> {
  // Collect the names that the texts link to.
  const linked = new Set(
    standards.flatMap(({ text }) =>
      Array.from(text.matchAll(LINK), (match) => match[1]),
    ),
  );

  // Keep only real standards that have no file in the project.
  const missing: string[] = [];

  for (const { name } of rede.standards) {
    const file = resolveInside(project, `${STANDARDS_FOLDER}/${name}.md`);

    if (linked.has(name) && (await readText(file)) === undefined) {
      missing.push(name);
    }
  }

  return missing;
}
