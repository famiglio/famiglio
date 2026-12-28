/**
 * @file Writes a greeting. Replace it with the first code of the project.
 */

/**
 * Writes a greeting for a person.
 * @param name - The name of the person. Without it, the greeting is for all.
 * @returns The greeting.
 */
export function greet(name = ''): string {
  return `Hello, ${name.trim() || 'world'}!`;
}
