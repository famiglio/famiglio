/**
 * @file Reads the versions of the standards from the list in `AGENTS.md`.
 */

import { LIST_LINE } from './list-line.ts';

/**
 * The end of a line of the list. The version goes in the name of a tag, so it
 * must be only a version.
 */
const VERSION_END = /, from rede (\d+\.\d+\.\d+(?:-[0-9a-z.-]+)?)$/i;

/**
 * Finds which version of rede each standard comes from, as the list says.
 * @param text - The text of `AGENTS.md`.
 * @returns The versions, by name. A line without a version is left out.
 */
export function listedVersions(text: string): Map<string, string> {
  const versions = new Map<string, string>();

  for (const line of text.split(/\r?\n/)) {
    const name = LIST_LINE.exec(line)?.[1];
    const version = VERSION_END.exec(line.trimEnd())?.[1];

    if (name !== undefined && version !== undefined) {
      versions.set(name, version);
    }
  }

  return versions;
}
