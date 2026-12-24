/**
 * @file Checks of the names that come from the person, before famiglio uses
 *   them in a path, a package or a command.
 */

import { UsageError } from './errors.ts';

const PROJECT_NAME = /^[a-z0-9][a-z0-9._-]*$/;
const OWNER = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9]))*$/i;

/**
 * Checks the name of a project, which is also the name of its folder, of its
 * package and of its repository: lowercase letters, digits, `.`, `_` and `-`,
 * up to 100 characters, and it starts with a letter or a digit.
 * @param name - The name to check.
 * @param usage - The usage of the command, for the error.
 * @returns The same name, when it is valid.
 * @throws {UsageError} When the name is not valid.
 */
export function validateProjectName(name: string, usage: string): string {
  if (name.length > 100 || !PROJECT_NAME.test(name)) {
    throw new UsageError(
      `"${name}" is not a valid project name. Use lowercase letters, digits, ".", "_" and "-", start with a letter or a digit, and use up to 100 characters.`,
      usage,
    );
  }

  return name;
}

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
