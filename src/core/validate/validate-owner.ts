/**
 * @file Checks the name of a GitHub owner, before famiglio uses it.
 */

import { UsageError } from '../errors/usage-error.ts';

const OWNER = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9]))*$/i;

/**
 * Checks a GitHub owner, which is a user or an organization: letters, digits
 * and single hyphens between them, up to 39 characters.
 * @param owner - The owner to check.
 * @param usage - The usage of the command, for the error.
 * @returns The same owner, when it is valid.
 * @throws {UsageError} When the owner is not valid.
 */
export function validateOwner(owner: string, usage: string): string {
  if (owner.length > 39 || !OWNER.test(owner)) {
    throw new UsageError(
      `"${owner}" is not a valid GitHub owner. Use letters, digits and single hyphens between them, up to 39 characters.`,
      usage,
    );
  }

  return owner;
}
