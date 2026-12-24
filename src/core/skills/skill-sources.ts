/**
 * @file The Famiglio tools that have agent skills.
 */

/**
 * The tools with skills. Each one is a repository of famiglio on GitHub.
 */
export const SKILLS = ['rites', 'cantrips', 'spellbook'] as const;

/**
 * The name of a tool with skills.
 */
export type SkillSource = (typeof SKILLS)[number];
