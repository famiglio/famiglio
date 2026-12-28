/**
 * @file Reads the texts of a template for the places in the shared files.
 */

import { readText } from '../files/read-text.ts';
import { resolveInside } from '../files/resolve-inside.ts';
import { isRecord } from '../json/is-record.ts';
import { PLACES_FILE } from './places-file.ts';

/**
 * Reads the texts of one template.
 * @param folder - The absolute path of the template.
 * @returns The text of each place, by name. It is empty without the file.
 * @throws {TypeError} When a value is not a text.
 */
export async function readPlaces(folder: string): Promise<Map<string, string>> {
  const file = resolveInside(folder, PLACES_FILE);
  const data: unknown = JSON.parse((await readText(file)) ?? '{}');
  if (!isRecord(data)) {
    throw new TypeError(`${file} is not an object.`);
  }

  const places = new Map<string, string>();

  for (const [name, text] of Object.entries(data)) {
    if (typeof text !== 'string') {
      throw new TypeError(`${file}: "${name}" is not a text.`);
    }

    places.set(name, text);
  }

  return places;
}
