/**
 * @file The question about which standards to add.
 */

import type { CommandContext } from '../../../core/args/command-context.ts';
import { createPrompter } from '../../../core/prompt/create-prompter.ts';
import type { Rede, Standard } from '../../../core/rede/rede.ts';
import { chooseStandards } from '../../../core/standards/choose-standards.ts';

/**
 * Shows the standards, and asks which ones to add, by number or by name.
 * @param rede - The standards to choose from.
 * @param usage - The usage of the command, for its errors.
 * @param context - The streams and the settings.
 * @returns The standards that the person chose.
 */
export async function askStandards(
  rede: Rede,
  usage: string,
  context: CommandContext,
): Promise<Standard[]> {
  const prompter = createPrompter({
    input: context.stdin,
    output: context.stderr,
    interactive: context.settings.interactive,
    yes: false,
    usage,
  });

  // Show a numbered list, so that a number is enough for an answer.
  const lines = rede.standards.map(
    ({ title, name, appliesTo }, index) =>
      `  ${String(index + 1).padStart(2)}. ${title} (${name}), for ${appliesTo.join(', ')}\n`,
  );

  context.stderr.write(lines.join(''));

  try {
    const answer = await prompter.text({
      message: 'Standards to add, by number or name, with spaces between them',
      option: '[names...] or --for',
    });

    // Split the answer into words, and turn each number into a name. A number
    // out of the list stays as it is, and the check of the names refuses it.
    const names = answer
      .split(/[\s,]+/)
      .filter((word) => word !== '')
      .map((word) =>
        /^\d+$/.test(word)
          ? (rede.standards[Number(word) - 1]?.name ?? word)
          : word,
      );

    return chooseStandards(rede, names, [], usage);
  } finally {
    prompter.close();
  }
}
