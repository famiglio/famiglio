/**
 * @file The list of the commands. To add one, write it in its own folder, and
 *   put it here.
 */

import type { Command } from '../core/args/command.ts';
import { add } from './add/index.ts';
import { create } from './create/index.ts';
import { doctor } from './doctor/index.ts';
import { notReady } from './not-ready.ts';

/**
 * The commands, in the order of the help.
 */
export const COMMANDS: readonly Command[] = [
  create,
  add,
  doctor,
  notReady('update', '[part]', 'Update what the project already has'),
];
