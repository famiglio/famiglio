/**
 * @file Finds the original text of the standards that famiglio did not write,
 *   to tell an old copy from one that somebody edited.
 */

import { Problem } from '../errors/problem.ts';
import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import type { Recorded } from '../record/recorded.ts';
import { hashText } from '../rede/hash-text.ts';
import { withRedeFiles } from '../rede/with-rede-files.ts';
import { listedVersions } from './listed-versions.ts';

/**
 * Gets the hash that each standard had in the version of rede that `AGENTS.md`
 * says. It gives the same data as the record, so both work in the same way.
 * @param project - The folder of the project.
 * @param names - The standards that are not in the record.
 * @param env - The environment, for Git.
 * @returns The originals, by name. One is missing when `AGENTS.md` has no
 *   version for it, or when that version does not have it.
 */
export async function originalCopies(
  project: string,
  names: readonly string[],
  env: NodeJS.ProcessEnv,
): Promise<Map<string, Recorded>> {
  const originals = new Map<string, Recorded>();

  if (names.length === 0) {
    return originals;
  }

  // 1. Group the standards by version, to download each version once.
  const agents = await readText(resolveInside(project, 'AGENTS.md'));
  const versions = listedVersions(agents ?? '');
  const wanted = new Set(names.map((name) => versions.get(name)));

  for (const version of wanted) {
    if (version === undefined) {
      continue;
    }

    // 2. Read the original text of each one.
    try {
      await withRedeFiles(version, env, async (folder) => {
        for (const name of names) {
          const text = await readText(
            resolveInside(folder, `standards/${name}.md`),
          );

          if (text !== undefined && versions.get(name) === version) {
            originals.set(name, { version, sha256: hashText(text) });
          }
        }
      });
    } catch (error) {
      // Somebody can have typed a version that does not exist. Then nobody
      // knows if the copy is edited, and it stays as it is.
      if (!(error instanceof Problem)) {
        throw error;
      }
    }
  }

  return originals;
}
