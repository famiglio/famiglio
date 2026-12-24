/**
 * @file Writes the files of a template in a project, and records what it wrote.
 */

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { resolveInside } from '../files/resolve-inside.ts';
import { fillPlaceholders } from './fill-placeholders.ts';
import { hashFileText } from './hash-file-text.ts';
import { RECORD_FILE } from './record-file.ts';
import type { TemplateValues } from './template-values.ts';
import { writeNew } from './write-new.ts';

/**
 * The folder of the templates, next to `src/` or `dist/`.
 */
const TEMPLATES = fileURLToPath(
  new URL('../../../templates/', import.meta.url),
);

/**
 * Writes the files of a template, and the record with a hash of each one. It
 * never replaces a file that exists.
 * @param template - The name of the template, such as `base`.
 * @param target - The folder of the project.
 * @param values - The values of the project.
 * @returns The paths of the files of the template, inside the project.
 */
export async function writeTemplate(
  template: string,
  target: string,
  values: TemplateValues,
): Promise<string[]> {
  // 1. List the files of the template, in a fixed order.
  const root = resolveInside(TEMPLATES, template);
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const sources = entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .toSorted((a, b) => a.localeCompare(b));
  const hashes: Record<string, string> = {};

  // 2. Write each file with the values of the project, and compute its hash.
  for (const source of sources) {
    // npm leaves .gitignore out of a package, so the template calls it
    // _gitignore.
    const file = path
      .relative(root, source)
      .replaceAll(path.sep, '/')
      .replace(/(^|\/)_gitignore$/, '$1.gitignore');
    const text = fillPlaceholders(file, await readFile(source, 'utf8'), values);

    await writeNew(resolveInside(target, file), text);
    hashes[file] = hashFileText(text);
  }

  // 3. Write the record, to know later which files somebody edited.
  const record = { version: 1, template, files: hashes };

  await writeNew(
    resolveInside(target, RECORD_FILE),
    `${JSON.stringify(record, undefined, 2)}\n`,
  );

  return Object.keys(hashes);
}
