/**
 * @file The question about which skills to add.
 */

import type { CommandContext } from '../../../core/args/command-context.ts';
import { createPrompter } from '../../../core/prompt/create-prompter.ts';
import { parseSkills } from '../../../core/skills/parse-skills.ts';
import {
  SKILLS,
  type SkillSource,
} from '../../../core/skills/skill-sources.ts';

/**
 * Shows the tools with skills, and asks which ones to add.
 * @param usage - The usage of the command, for its errors.
 * @param context - The streams and the settings.
 * @returns The tools that the person chose.
 */
export async function askSkills(
  usage: string,
  context: CommandContext,
): Promise<SkillSource[]> {
  const prompter = createPrompter({
    input: context.stdin,
    output: context.stderr,
    interactive: context.settings.interactive,
    yes: false,
    usage,
  });
  const lines = SKILLS.map((name, index) => `  ${index + 1}. ${name}\n`);

  context.stderr.write(lines.join(''));

  try {
    const answer = await prompter.text({
      message: 'Skills to add, by number or name, with spaces between them',
      option: '[names...]',
    });

    return parseSkills(answer, usage);
  } finally {
    prompter.close();
  }
}
