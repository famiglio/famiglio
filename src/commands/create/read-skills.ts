/**
 * @file Reads the answer about the skills, where `none` means no skills.
 */

import { parseSkills } from '../../core/skills/parse-skills.ts';
import type { SkillSource } from '../../core/skills/skill-sources.ts';

/**
 * Reads the names of the skills, where `none` means no skills.
 * @param text - What the person typed, if anything.
 * @param usage - The usage of the command, for the error.
 * @returns The tools, or undefined when the person typed nothing.
 */
export function readSkills(
  text: string | undefined,
  usage: string,
): SkillSource[] | undefined {
  if (text === undefined) {
    return undefined;
  }

  return text.trim() === 'none' ? [] : parseSkills(text, usage);
}
