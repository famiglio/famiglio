/**
 * @file `famiglio add plugin`: the plugin of rede for Claude Code.
 */

import type { CommandContext } from '../../../core/args/command-context.ts';
import type { CommandInput } from '../../../core/args/command-input.ts';
import { EXIT } from '../../../core/errors/exit.ts';
import { UsageError } from '../../../core/errors/usage-error.ts';
import { addToProject } from '../../../core/plugin/add-to-project.ts';
import { CLAUDE_SETTINGS } from '../../../core/plugin/claude-settings.ts';
import { installForUser } from '../../../core/plugin/install-for-user.ts';
import { checkPrograms } from '../../../core/process/check-programs.ts';
import { projectFolder } from '../../../core/project/project-folder.ts';
import { refuseOptions } from '../refuse-options.ts';
import { askScope } from './ask-scope.ts';
import { SCOPES } from './scope.ts';

/**
 * Adds the plugin of rede to Claude Code.
 * @param names - The arguments after `plugin`: there must be none.
 * @param input - The options of the command.
 * @param context - The folder, the output and the settings.
 * @returns The exit code.
 */
export async function addPluginPart(
  names: readonly string[],
  input: CommandInput,
  context: CommandContext,
): Promise<number> {
  // 1. Check the command line, before any work.
  refuseOptions('plugin', ['for', 'force'], input);

  if (names.length > 0) {
    throw new UsageError(
      `"${names.join(' ')}" is too much: "add plugin" takes no names`,
      input.usage,
    );
  }

  // An unknown scope is an error, and a missing one is a question.
  const given = input.values['scope'];
  const asked = SCOPES.find((scope) => scope === given);

  if (given !== undefined && asked === undefined) {
    throw new UsageError(
      `"${String(given)}" is not a scope. Use one of: ${SCOPES.join(', ')}.`,
      input.usage,
    );
  }

  // 2. Check that Claude Code is on this computer.
  await checkPrograms(
    [{ program: 'claude', why: 'to use the plugin' }],
    context.settings.path,
  );

  // 3. Find out where to install it.
  const scope = asked ?? (await askScope(input.usage, context));
  const { output } = context;

  // 4a. For the person: Claude Code installs it, and the project does not change.
  if (scope === 'user') {
    await output.during(
      'Installing the plugin of rede for you',
      async (onLine) => installForUser(context.cwd, context.env, onLine),
    );
    output.done('Claude Code has the plugin of rede in all your projects');

    return EXIT.ok;
  }

  // 4b. For the project: write it in the shared settings.
  const project = await projectFolder(context);
  const isChanged = (await addToProject(project)) === 'changed';

  // 5. Say what happened, and what is left to do.
  output.done(
    isChanged
      ? `Added the plugin of rede to ${CLAUDE_SETTINGS}`
      : `${CLAUDE_SETTINGS} already has the plugin of rede`,
  );

  if (isChanged) {
    output.step(
      'Commit the file, so that everyone gets the plugin when they trust the project in Claude Code',
    );
  }

  return EXIT.ok;
}
