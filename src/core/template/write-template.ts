/**
 * @file Writes the files of a template in a project, and records what it wrote.
 */

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { resolveInside } from '../files/resolve-inside.ts';
import { checkPlaces } from './check-places.ts';
import { fillPlaceholders } from './fill-placeholders.ts';
import { fillPlaces } from './fill-places.ts';
import { hashFileText } from './hash-file-text.ts';
import { listFiles } from './list-files.ts';
import { mergePackage } from './merge-package.ts';
import { readPlaces } from './read-places.ts';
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
 * The template that all the others start from.
 */
const BASE = 'base';

/**
 * Writes the files of a template on top of the ones of `base`, and the record
 * with a hash of each one. It never replaces a file that exists.
 * @param template - The name of the template, such as `node`.
 * @param target - The folder of the project.
 * @param values - The values of the project.
 * @returns The paths of the files that it wrote, inside the project.
 */
export async function writeTemplate(
  template: string,
  target: string,
  values: TemplateValues,
): Promise<string[]> {
  // 1. List the files of the base template, then the ones of this template,
  // each with its sources. The texts of this template replace the ones of base.
  const sources = new Map<string, string[]>();
  const places = new Map<string, string>();
  const layers = new Set([BASE, template]);

  for (const layer of layers) {
    const folder = resolveInside(TEMPLATES, layer);
    const found = await listFiles(folder);
    const layerPlaces = await readPlaces(folder);

    for (const [file, source] of found) {
      sources.set(file, [...(sources.get(file) ?? []), source]);
    }

    for (const [name, text] of layerPlaces) {
      places.set(name, text);
    }
  }

  // 2. Read them all before the first write, so that a mistake in a template
  // leaves no files. The order is fixed, so that the record is always the same.
  const texts = new Map<string, string>();
  const allSources: string[] = [];
  const files = [...sources].toSorted(([a], [b]) => a.localeCompare(b));

  for (const [file, paths] of files) {
    let source = '';

    // The template adds to package.json, and replaces any other file of base.
    for (const from of paths) {
      const next = await readFile(from, 'utf8');

      allSources.push(next);
      source =
        file === 'package.json' && source !== ''
          ? mergePackage(source, next)
          : next;
    }

    // The places come first: their texts can have values of the project, but a
    // value must never become a place.
    texts.set(file, fillPlaceholders(file, fillPlaces(source, places), values));
  }

  checkPlaces(allSources, places);

  // 3. Write each file, and compute its hash.
  const hashes: Record<string, string> = {};

  for (const [file, text] of texts) {
    await writeNew(resolveInside(target, file), text);
    hashes[file] = hashFileText(text);
  }

  // 4. Write the record, to know later which files somebody edited.
  const record = { version: 1, template, files: hashes };

  await writeNew(
    resolveInside(target, RECORD_FILE),
    `${JSON.stringify(record, undefined, 2)}\n`,
  );

  return Object.keys(hashes);
}
