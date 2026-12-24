/**
 * @file Gets the standards of the latest rede: the version from npm, and the
 *   files from the tag of that version. It checks and reads everything in
 *   memory, before a command writes in the project.
 */

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { runOrFail } from '../process/run-or-fail.ts';
import { latestVersion } from './latest-version.ts';
import { readStandards } from './read-standards.ts';
import type { Rede } from './rede.ts';

/**
 * The repository of rede.
 */
const REPOSITORY = 'https://github.com/famiglio/rede';

/**
 * Downloads the standards of the latest version of rede.
 * @param env - The environment, for Git.
 * @returns The version and its standards.
 * @throws {Problem} When npm or GitHub do not answer, or a file is wrong.
 */
export async function downloadRede(env: NodeJS.ProcessEnv): Promise<Rede> {
  // 1. Ask npm which version is the latest.
  const version = await latestVersion();

  // 2. Clone only that version, in a temporary folder.
  const folder = await mkdtemp(path.join(tmpdir(), 'famiglio-rede-'));

  try {
    await runOrFail(
      'git',
      [
        'clone',
        '--quiet',
        '--depth=1',
        `--branch=v${version}`,
        REPOSITORY,
        folder,
      ],
      // Without it, Git can wait for a password that nobody types.
      { env: { ...env, GIT_TERMINAL_PROMPT: '0' } },
    );

    // 3. Read everything in memory, so that the folder can go away.
    return { version, standards: await readStandards(folder) };
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
