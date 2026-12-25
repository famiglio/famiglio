/**
 * @file Gets the standards of the latest rede: the version from npm, and the
 *   files from the tag of that version. It checks and reads everything in
 *   memory, before a command writes in the project.
 */

import { latestVersion } from './latest-version.ts';
import { readStandards } from './read-standards.ts';
import type { Rede } from './rede.ts';
import { withRedeFiles } from './with-rede-files.ts';

/**
 * Downloads the standards of the latest version of rede.
 * @param env - The environment, for Git.
 * @returns The version and its standards.
 * @throws {Problem} When npm or GitHub do not answer, or a file is wrong.
 */
export async function downloadRede(env: NodeJS.ProcessEnv): Promise<Rede> {
  const version = await latestVersion();

  return withRedeFiles(version, env, async (folder) => ({
    version,
    standards: await readStandards(folder),
  }));
}
