/**
 * @file Makes a command that comes in a later step of the plan,
 *   https://github.com/famiglio/famiglio/issues/21. Until then, it only has its
 *   help.
 */

import type { Command } from '../core/args/command.ts';
import { Problem } from '../core/errors/problem.ts';

/**
 * Makes a command that is not ready yet.
 * @param name - The name of the command.
 * @param args - Its arguments, for the help.
 * @param summary - What it will do, in one line.
 * @returns The command.
 */
export function notReady(name: string, args: string, summary: string): Command {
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
