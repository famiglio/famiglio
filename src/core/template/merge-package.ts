/**
 * @file Adds what a template needs to the `package.json` of the base template.
 */

import { isRecord } from '../json/is-record.ts';

/**
 * Adds the fields of a template to a `package.json`. A group, such as the
 * scripts, keeps what it has and stays in the order of its names, as Prettier
 * wants it. Another field, such as the version, takes the new value.
 * @param base - The text of the `package.json` that gets the fields.
 * @param addition - The text of a `package.json` with only what is new.
 * @returns The text with both.
 * @throws {TypeError} When a text is not a JSON object.
 */
export function mergePackage(base: string, addition: string): string {
  const merged: unknown = JSON.parse(base);
  const added: unknown = JSON.parse(addition);

  if (!isRecord(merged) || !isRecord(added)) {
    throw new TypeError('The package.json of a template is not an object.');
  }

  for (const [key, value] of Object.entries(added)) {
    const current = merged[key];

    merged[key] =
      isRecord(current) && isRecord(value)
        ? Object.fromEntries(
            Object.entries({ ...current, ...value }).toSorted(([a], [b]) =>
              a.localeCompare(b, 'en'),
            ),
          )
        : value;
  }

  return `${JSON.stringify(merged, undefined, 2)}\n`;
}
