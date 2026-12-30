/**
 * @file The templates that a template is made of.
 */

/**
 * The template that all the others start from.
 */
const BASE = 'base';

/**
 * The template between `base` and another one, for the ones that have it.
 */
const PARENTS: ReadonlyMap<string, string> = new Map([
  ['nextjs-monorepo', 'monorepo'],
]);

/**
 * Lists the templates that a template is made of.
 * @param template - The name of the template, such as `node`.
 * @returns The names, each one once, in the order to write them: `base` is the
 *   first, and the template is the last.
 */
export function templateLayers(template: string): Set<string> {
  const parent = PARENTS.get(template);

  return new Set([BASE, ...(parent === undefined ? [] : [parent]), template]);
}
