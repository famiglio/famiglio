/**
 * @file Gives the files of one version of rede for a short time.
 */

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { runOrFail } from '../process/run-or-fail.ts';

/**
 * The repository of rede.
 */
const REPOSITORY = 'https://github.com/famiglio/rede';

/**
 * Clones one version of rede in a temporary folder, reads it, and removes it.
 * @param version - The version, already checked: it goes in the name of a tag.
 * @param env - The environment, for Git.
 * @param read - Reads what it needs from the folder.
 * @returns What `read` gives back.
 * @throws {Problem} When GitHub does not answer, or has no such version.
 */
export async function withRedeFiles<T>(
  version: string,
  env: NodeJS.ProcessEnv,
  read: (folder: string) => Promise<T>,
): Promise<T> {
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

    return await read(folder);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
