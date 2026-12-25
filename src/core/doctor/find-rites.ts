/**
 * @file Finds rites in the project.
 */

import { realpath } from 'node:fs/promises';
import path from 'node:path';

import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { isRecord } from '../json/is-record.ts';
import { readJson } from '../json/read-json.ts';
import { canUseRites } from './can-use-rites.ts';
import type { Finding } from './finding.ts';
import { isPackage } from './is-package.ts';

/**
 * Finds the script of rites in the project. It does not go through pnpm, which
 * can install packages before it runs a command.
 * @param project - The folder of the project.
 * @returns The path of the script, or the finding when there is none.
 */
export async function findRites(project: string): Promise<string | Finding> {
  // Every missing piece gives the same kind of finding, with another fix.
  const missing = (message: string, fix: string): Finding => ({
    part: 'versions',
    name: 'rites',
    status: 'missing',
    message,
    fix,
  });

  // 1. Does the project ask for rites?
  if (!(await canUseRites(project))) {
    return missing(
      'The project does not have rites, which checks the versions of Node.js and pnpm.',
      'pnpm add -D @famiglio/rites',
    );
  }

  // 2. Is it installed, and where is its script?
  // In its own repository, it is the project.
  const isRites = await isPackage(project, '@famiglio/rites');
  const folder = isRites
    ? project
    : resolveInside(project, 'node_modules/@famiglio/rites');
  const rites = await readJson(path.join(folder, 'package.json'));
  const bin = isRecord(rites?.['bin']) ? rites['bin']['rites'] : undefined;

  if (typeof bin !== 'string') {
    return missing(
      'rites is in package.json, but it is not installed.',
      'pnpm install',
    );
  }

  const script = resolveInside(folder, bin);

  // 3. A new clone of rites does not have the script before the build.
  const isUnbuilt = isRites && (await readText(script)) === undefined;

  // pnpm links its packages: Node.js needs the real path of the script.
  return isUnbuilt
    ? missing('This is rites, and it is not built.', 'pnpm build')
    : realpath(script);
}
