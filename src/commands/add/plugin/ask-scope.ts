/**
 * @file The question about where to install the plugin.
 */

import type { CommandContext } from '../../../core/args/command-context.ts';
import { createPrompter } from '../../../core/prompt/create-prompter.ts';
import { type Scope, SCOPES } from './scope.ts';

/**
 * Asks where to install the plugin.
 * @param usage - The usage of the command, for its errors.
 * @param context - The streams and the settings.
 * @returns The answer, or `project` when nobody can answer.
 */
export async function askScope(
  usage: string,
  context: CommandContext,
): Promise<Scope> {
  const prompter = createPrompter({
    input: context.stdin,
    output: context.stderr,
    interactive: context.settings.interactive,
    yes: false,
    usage,
  });

  try {
    return await prompter.choose({
      message:
        'Where to install the plugin: in this project, for everyone who works on it (recommended), or for you, in all your projects',
      option: '--scope',
      choices: SCOPES,
      default: 'project',
    });
  } finally {
    prompter.close();
  }
}
