/**
 * @file Adds what a template needs to the `package.json` of the base template.
 */

import { isRecord } from '../json/is-record.ts';

/**
 * Adds the fields of a template to a `package.json`. A group, such as the
 * scripts, keeps what it has and stays in the order of its names, as Prettier
 * wants it. Another field, such as the version, takes the new value. A field
 * that only the template has goes before the next one that both have, so its
 * place in the template decides.
 * @param base - The text of the `package.json` that gets the fields.
 * @param addition - The text of a `package.json` with only what is new.
 * @returns The text with both.
 * @throws {TypeError} When a text is not a JSON object.
 */
export function mergePackage(base: string, addition: string): string {
  const current: unknown = JSON.parse(base);
  const added: unknown = JSON.parse(addition);

  if (!isRecord(current) || !isRecord(added)) {
    throw new TypeError('The package.json of a template is not an object.');
  }

  // Find the place of each new field.
  const names = Object.keys(current);
  const addedNames = Object.keys(added);

  for (const [index, name] of addedNames.entries()) {
    if (names.includes(name)) {
      continue;
    }

    const next = addedNames
      .slice(index)
      .find((other) => Object.hasOwn(current, other));

    names.splice(
      next === undefined ? names.length : names.indexOf(next),
      0,
      name,
    );
  }

  // Take the value of each field, and join the groups that both have.
  const merged: Record<string, unknown> = {};

  for (const name of names) {
    const from = current[name];
    const to = added[name];

    merged[name] =
      isRecord(from) && isRecord(to)
        ? Object.fromEntries(
            Object.entries({ ...from, ...to }).toSorted(([a], [b]) =>
              a.localeCompare(b, 'en'),
            ),
          )
        : (to ?? from);
  }

  return `${JSON.stringify(merged, undefined, 2)}\n`;
}
