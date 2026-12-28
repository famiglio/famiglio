/**
 * @file Checks that each text of a template has its place.
 */

/**
 * Checks that each text has a place in at least one file. A wrong name would
 * otherwise lose the text without an error.
 * @param sources - The texts of all the files, before the places are filled.
 * @param places - The text of each place, by name.
 * @throws {Error} When a text has no place.
 */
export function checkPlaces(
  sources: readonly string[],
  places: ReadonlyMap<string, string>,
): void {
  for (const name of places.keys()) {
    if (sources.every((source) => !source.includes(`{{place:${name}}}`))) {
      throw new Error(
        `The templates have a text for "${name}", but no file has {{place:${name}}}.`,
      );
    }
  }
}
