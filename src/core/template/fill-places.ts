/**
 * @file Puts the texts of a template in the places of a shared file.
 */

/**
 * A place that is alone on its line. A table needs its bars around it, and YAML
 * needs a comment, so they go away with it.
 */
const LINE = /^[ |#]*\{\{place:([a-z-]+)\}\}[ |]*\n/gm;

/**
 * A place inside a line.
 */
const INLINE = /\{\{place:([a-z-]+)\}\}/g;

/**
 * Puts the texts in the places, such as `{{place:about}}`. Without a text, the
 * place leaves nothing, and its line goes away if it has nothing else.
 * @param source - The text of the file.
 * @param places - The text of each place, by name.
 * @returns The text without places.
 */
export function fillPlaces(
  source: string,
  places: ReadonlyMap<string, string>,
): string {
  return source
    .replaceAll(LINE, (_, name: string) => {
      const text = places.get(name) ?? '';

      return text === '' ? '' : `${text}\n`;
    })
    .replaceAll(INLINE, (_, name: string) => places.get(name) ?? '');
}
