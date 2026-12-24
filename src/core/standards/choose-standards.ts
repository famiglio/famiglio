/**
 * @file Chooses the standards by name and by kind of project.
 */

import { UsageError } from '../errors/usage-error.ts';
import type { Rede, Standard } from '../rede/rede.ts';

/**
 * Chooses the standards by name and by kind of project.
 * @param rede - The standards to choose from.
 * @param names - What the person typed, such as `git-commits`.
 * @param kinds - The kinds of project, each with the standards for `all`.
 * @param usage - The usage of the command, for the error.
 * @returns The standards, in the order of rede.
 * @throws {UsageError} When a name or a kind does not exist.
 */
export function chooseStandards(
  rede: Rede,
  names: readonly string[],
  kinds: readonly string[],
  usage: string,
): Standard[] {
  // What the person can ask for depends on this version of rede.
  const knownNames = rede.standards.map(({ name }) => name);
  const knownKinds = [
    ...new Set(rede.standards.flatMap(({ appliesTo }) => appliesTo)),
  ];

  // Refuse a wrong name or kind, before anything is written.
  for (const name of names) {
    if (!knownNames.includes(name)) {
      throw new UsageError(
        `"${name}" is not a standard of rede. Use one of: ${knownNames.join(', ')}.`,
        usage,
      );
    }
  }

  for (const kind of kinds) {
    if (!knownKinds.includes(kind)) {
      throw new UsageError(
        `"${kind}" is not a kind of project. Use one of: ${knownKinds.join(', ')}.`,
        usage,
      );
    }
  }

  // Take the standards with one of the names. A kind also takes the ones for
  // all projects. The order is always the one of rede.
  return rede.standards.filter(
    ({ name, appliesTo }) =>
      names.includes(name) ||
      (kinds.length > 0 &&
        appliesTo.some((kind) => kind === 'all' || kinds.includes(kind))),
  );
}
