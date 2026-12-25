/**
 * @file The check of the standards of rede.
 */

import { downloadRede } from '../rede/download-rede.ts';
import { standardNames } from '../standards/standard-names.ts';
import { compareStandards } from './compare-standards.ts';
import type { Finding } from './finding.ts';
import { isPackage } from './is-package.ts';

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
  const names = await standardNames(project);

  // Without standards there is nothing to compare, so do not download rede.
  if (names.length === 0) {
    // rede itself has the originals in another folder, and needs no copies.
    if (await isPackage(project, '@famiglio/rede')) {
      return [
        {
          part: 'standards',
          name: null,
          status: 'ok',
          message: 'This is rede: its standards are the originals.',
          fix: null,
        },
      ];
    }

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

  return compareStandards(project, names, await downloadRede(env), env);
}
