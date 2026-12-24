/**
 * @file Writes the files of a template in a project, with the values of the
 *   project in place of the placeholders, and records what it wrote.
 */

import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { readText, resolveInside, writeText } from './files.ts';

/**
 * The folder of the templates, next to `src/` or `dist/`.
 */
const TEMPLATES = fileURLToPath(new URL('../../templates/', import.meta.url));

/**
 * The record of what famiglio wrote from its own templates.
 */
export const RECORD_FILE = '.config/famiglio/famiglio.json';

/**
 * The values that take the place of the placeholders, such as `{{name}}`.
 */
export interface TemplateValues {
  /**
   * The name of the project.
   */
  name: string;
  /**
   * What the project is, in one line.
   */
  description: string;
  /**
   * The GitHub user or organization that owns the project.
   */
  owner: string;
  /**
   * The person in the license.
   */
  author: string;
  /**
   * The year in the license.
   */
  year: string;
}

/**
 * Puts the values in the text of one file. Other braces, such as the
 * expressions of GitHub Actions, stay as they are.
 * @param file - The path of the file, to escape the values in JSON.
 * @param text - The text of the template.
 * @param values - The values of the project.
 * @returns The text for the project.
 */
export function fillPlaceholders(
  file: string,
  text: string,
  values: TemplateValues,
): string {
  return text.replaceAll(
    /\{\{(name|description|owner|author|year)\}\}/g,
    (_, key: keyof TemplateValues) =>
      file.endsWith('.json')
        ? JSON.stringify(values[key]).slice(1, -1)
        : values[key],
  );
}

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
  const root = resolveInside(TEMPLATES, template);
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const sources = entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .toSorted((a, b) => a.localeCompare(b));
  const hashes: Record<string, string> = {};

  for (const source of sources) {
    // npm leaves .gitignore out of a package, so the template calls it
    // _gitignore.
    const file = path
      .relative(root, source)
      .replaceAll(path.sep, '/')
      .replace(/(^|\/)_gitignore$/, '$1.gitignore');
    const text = fillPlaceholders(file, await readFile(source, 'utf8'), values);

    await writeNew(resolveInside(target, file), text);
    hashes[file] = hash(text);
  }

  const record = { version: 1, template, files: hashes };

  await writeNew(
    resolveInside(target, RECORD_FILE),
    `${JSON.stringify(record, undefined, 2)}\n`,
  );

  return Object.keys(hashes);
}

/**
 * Writes a file that does not exist yet, and its folders.
 * @param file - The absolute path of the file.
 * @param text - The text to write.
 */
async function writeNew(file: string, text: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, text, { flag: 'wx' });
}

/**
 * Updates the hash of a file that famiglio itself changed after it wrote the
 * template, such as `AGENTS.md` with its list of standards. A file that somebody
 * edited keeps the old hash, so that it still counts as edited.
 * @param project - The folder of the project.
 * @param file - The path of the file, inside the project.
 * @param before - Its text before the change.
 * @param after - Its text after the change.
 */
export async function updateTemplateRecord(
  project: string,
  file: string,
  before: string,
  after: string,
): Promise<void> {
  const recordFile = resolveInside(project, RECORD_FILE);
  const text = await readText(recordFile);
  const oldHash = `"${file}": "${hash(before)}"`;

  if (text?.includes(oldHash) === true) {
    await writeText(
      recordFile,
      text.split(oldHash).join(`"${file}": "${hash(after)}"`),
    );
  }
}

/**
 * Computes the hash of a text for the record.
 * @param text - The text of a file.
 * @returns The SHA-256, in hexadecimal.
 */
function hash(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}
