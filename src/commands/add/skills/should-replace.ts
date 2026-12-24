/**
 * @file The question before a skill that somebody edited is replaced.
 */

import type { CommandContext } from '../../../core/args/command-context.ts';
import { createPrompter } from '../../../core/prompt/create-prompter.ts';

/**
 * Asks before the command replaces skills that somebody edited.
 * @param names - The names of the edited skills.
 * @param usage - The usage of the command, for its errors.
 * @param context - The streams and the settings.
 * @returns True when the person wants to lose the changes.
 */
export async function shouldReplace(
  names: readonly string[],
  usage: string,
  context: CommandContext,
): Promise<boolean> {
  const prompter = createPrompter({
    input: context.stdin,
    output: context.stderr,
    interactive: context.settings.interactive,
    yes: false,
    usage,
  });

  try {
    return await prompter.confirm({
      message: `Somebody edited these skills: ${names.join(', ')}. Replace them, and lose the changes?`,
      option: '--force',
      default: false,
    });
  } finally {
    prompter.close();
  }
}
