/**
 * @file Reads the names of the tools that the person typed.
 */

import { UsageError } from '../errors/usage-error.ts';
import { SKILLS, type SkillSource } from './skill-sources.ts';

/**
 * Reads the names of the tools, or their numbers in the list, with spaces or
 * commas between them.
 * @param text - What the person typed.
 * @param usage - The usage of the command, for the error.
 * @returns The tools, once each, in the order of the list.
 * @throws {UsageError} When a name does not exist.
 */
export function parseSkills(text: string, usage: string): SkillSource[] {
  const words = text.split(/[\s,]+/).filter((word) => word !== '');
  const names = words.map((word) =>
    /^\d+$/.test(word) ? (SKILLS[Number(word) - 1] ?? word) : word,
  );

  for (const name of names) {
    if (SKILLS.every((known) => known !== name)) {
      throw new UsageError(
        `there are no skills of "${name}". Use one or more of: ${SKILLS.join(', ')}.`,
        usage,
      );
    }
  }

  return SKILLS.filter((known) => names.includes(known));
}
