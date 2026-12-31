/**
 * @file `famiglio add`: adds parts to a project that exists. It only chooses
 *   the part: each one has its own folder.
 */

import type { Command } from '../../core/args/command.ts';
import { UsageError } from '../../core/errors/usage-error.ts';
import { TELEMETRY_NOTE } from '../../core/skills/telemetry-note.ts';
import { addConfigPart } from './config/index.ts';
import { addPluginPart } from './plugin/index.ts';
import { addSkillsPart } from './skills/index.ts';
import { addStandardsPart } from './standards/index.ts';

/**
 * The parts that `add` knows.
 */
const PARTS = ['standards', 'plugin', 'skills', 'config'] as const;

/**
 * The `add` command.
 */
export const add: Command = {
  name: 'add',
  args: '<part> [names...]',
  summary: `Add parts to a project that exists: ${PARTS.join(', ')}`,
  options: {
    for: { type: 'string', multiple: true },
    force: { type: 'boolean' },
    scope: { type: 'string' },
  },
  optionHelp: {
    for: 'standards: add the ones for a kind of project, such as node or all',
    force: 'standards, skills, config: replace the files that somebody edited',
    scope:
      'plugin: install it in the project, or for the user (default: project)',
  },
  note: TELEMETRY_NOTE,
  async run(input, context) {
    // The first argument says which part to add, and the others belong to it.
    const [part, ...names] = input.positionals;

    // Each part has its own folder, with its own steps.
    switch (part) {
      case 'standards': {
        return addStandardsPart(names, input, context);
      }

      case 'plugin': {
        return addPluginPart(names, input, context);
      }

      case 'skills': {
        return addSkillsPart(names, input, context);
      }

      case 'config': {
        return addConfigPart(names, input, context);
      }

      default: {
        const problem =
          part === undefined ? 'a part is missing' : `"${part}" is not a part`;

        throw new UsageError(
          `${problem}. Use one of: ${PARTS.join(', ')}.`,
          input.usage,
        );
      }
    }
  },
};
