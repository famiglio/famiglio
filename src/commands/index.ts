/**
 * @file The commands of `famiglio`. `create` works. Each other one comes in its
 *   own step of the plan, https://github.com/famiglio/famiglio/issues/21: until
 *   then, it only has its help, and says that it is not ready.
 */

import type { Command } from '../core/args.ts';
import { Problem } from '../core/errors.ts';
import { create } from './create.ts';

/**
 * Makes a command that is not ready yet.
 * @param name - The name of the command.
 * @param args - Its arguments, for the help.
 * @param summary - What it will do, in one line.
 * @returns The command.
 */
function notReady(name: string, args: string, summary: string): Command {
  return {
    name,
    args,
    summary,
    options: {},
    optionHelp: {},
    run() {
      throw new Problem({
        what: `famiglio ${name} is not ready yet.`,
        why: 'It comes in a later step of the plan.',
        next: 'Follow the plan at https://github.com/famiglio/famiglio/issues/21.',
      });
    },
  };
}

/**
 * The commands, in the order of the help.
 */
export const COMMANDS: readonly Command[] = [
  create,
  notReady('add', '[part] [names...]', 'Add parts to a project that exists'),
  notReady('doctor', '', 'Show what is missing or old, and change nothing'),
  notReady('update', '[part]', 'Update what the project already has'),
];
