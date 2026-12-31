/**
 * @file The question about which configurations to add.
 */

import type { CommandContext } from '../../../core/args/command-context.ts';
import {
  CONFIG_NAMES,
  type ConfigName,
  CONFIGS,
} from '../../../core/configs/configs.ts';
import { parseConfigs } from '../../../core/configs/parse-configs.ts';
import type { Prompter } from '../../../core/prompt/prompter.ts';

/**
 * Shows the configurations with their files, and asks which ones to add.
 * @param prompter - Asks the questions of this run.
 * @param usage - The usage of the command, for its errors.
 * @param context - Where to print the list.
 * @returns The configurations that the person chose.
 */
export async function askConfigs(
  prompter: Prompter,
  usage: string,
  context: CommandContext,
): Promise<ConfigName[]> {
  const lines = CONFIG_NAMES.map(
    (name, index) =>
      `  ${index + 1}. ${name}: ${CONFIGS[name].files.map((file) => file.path).join(', ')}\n`,
  );

  context.stderr.write(lines.join(''));

  const answer = await prompter.text({
    message:
      'Configurations to add, by number or name, with spaces between them',
    option: '[names...]',
  });

  return parseConfigs(answer, usage);
}
