/**
 * @file Reads a configuration file from the installed package.
 */

import { Problem } from '../errors/problem.ts';
import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { readJson } from '../json/read-json.ts';
import type { ConfigFile } from './config-file.ts';
import { type ConfigName, CONFIGS } from './configs.ts';
import type { OriginalFile } from './original-file.ts';

/**
 * Reads the file in `node_modules`, so that it always fits the version of the
 * package that the project uses.
 * @param project - The folder of the project.
 * @param name - The configuration.
 * @param file - Which of its files.
 * @returns The text, and where it comes from.
 * @throws {Problem} When the package is not installed.
 */
export async function readOriginal(
  project: string,
  name: ConfigName,
  file: ConfigFile,
): Promise<OriginalFile> {
  const folder = `node_modules/${CONFIGS[name].package}`;
  const manifest = await readJson(
    resolveInside(project, `${folder}/package.json`),
  );
  const version = manifest?.['version'];

  if (typeof version !== 'string') {
    throw new Problem({
      what: `${CONFIGS[name].package} is not installed.`,
      why: `The ${name} configuration comes from this package.`,
      next: `Run pnpm install. If package.json does not have it, run pnpm add -D ${CONFIGS[name].package}.`,
    });
  }

  const source = resolveInside(
    project,
    `${folder}/assets/${file.asset ?? file.path}`,
  );

  return { path: file.path, text: await readText(source), source, version };
}
