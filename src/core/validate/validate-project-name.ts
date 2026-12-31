/**
 * @file Checks the name of a project, before famiglio uses it in a path, a
 *   package or a command.
 */

import { UsageError } from '../errors/usage-error.ts';

const PROJECT_NAME = /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/;

/**
 * Checks the name of a project, which is also the name of its folder, of its
 * package and of its repository: lowercase letters, digits, `.`, `_` and `-`,
 * up to 100 characters, and it starts and ends with a letter or a digit,
 * as a Python package must.
 * @param name - The name to check.
 * @param usage - The usage of the command, for the error.
 * @returns The same name, when it is valid.
 * @throws {UsageError} When the name is not valid.
 */
export function validateProjectName(name: string, usage: string): string {
  if (name.length > 100 || !PROJECT_NAME.test(name)) {
    throw new UsageError(
      `"${name}" is not a valid project name. Use lowercase letters, digits, ".", "_" and "-", start and end with a letter or a digit, and use up to 100 characters.`,
      usage,
    );
  }

  return name;
}
