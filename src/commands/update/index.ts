/**
 * @file `famiglio update`: updates the parts that a project has. It uses the
 *   checks of `famiglio doctor`, so the two always agree on what is old.
 */

import type { Command } from '../../core/args/command.ts';
import { guard } from '../../core/doctor/guard.ts';
import { EXIT } from '../../core/errors/exit.ts';
import { Problem } from '../../core/errors/problem.ts';
import { UsageError } from '../../core/errors/usage-error.ts';
import { projectFolder } from '../../core/project/project-folder.ts';
import { TELEMETRY_NOTE } from '../../core/skills/telemetry-note.ts';
import type { PartResult } from './part-result.ts';
import { reportPart } from './report-part.ts';
import { UPDATE_PARTS } from './update-parts.ts';

const NAMES = UPDATE_PARTS.map((part) => part.name).join(', ');

/**
 * The `update` command.
 */
export const update: Command = {
  name: 'update',
  args: '[part]',
  summary: `Update what the project already has: ${NAMES}`,
  options: { 'dry-run': { type: 'boolean' }, force: { type: 'boolean' } },
  optionHelp: {
    'dry-run': 'Show what would change, and write nothing',
    force: 'Replace the files that somebody edited',
  },
  note: `Without a part, it updates all of them. It exits with 1 when something stays old or edited.\n${TELEMETRY_NOTE}`,
  async run({ positionals, values, usage }, context) {
    // 1. Check the command line.
    const [wanted, ...others] = positionals;
    const parts = UPDATE_PARTS.filter(
      (part) => wanted === undefined || part.name === wanted,
    );

    if (parts.length === 0 || others.length > 0) {
      throw new UsageError(
        others.length > 0
          ? 'update takes one part, or none for all of them.'
          : `"${String(wanted)}" is not a part. Use one of: ${NAMES}.`,
        usage,
      );
    }

    // 2. Find the project.
    const { output } = context;
    const request = {
      project: await projectFolder(context),
      env: context.env,
      searchPath: context.settings.path,
      isDryRun: values['dry-run'] === true,
      shouldForce: values['force'] === true,
    };
    const results: PartResult[] = [];

    // 3. Update one part at a time, because two can write the same file.
    for (const part of parts) {
      // `guard` turns a failure into a finding, so that the other parts go on.
      let result: PartResult | undefined;
      const failure = await output.during(
        `${request.isDryRun ? 'Checking' : 'Updating'} the ${part.name}`,
        async () =>
          guard(part.name, async () => {
            result = await part.update(request);

            return [];
          }),
      );

      if (failure.length > 0) {
        result = { changed: [], left: failure };
      }

      if (result === undefined) {
        output.step(`Nothing to do: the project has no ${part.name}`);
        continue;
      }

      reportPart(part.name, result, request.isDryRun, output);
      results.push(result);
    }

    // 4. Without any part, there is nothing to update: say how to get one.
    if (results.length === 0) {
      throw new Problem({
        what: `The project has no ${parts.map((part) => part.name).join(', ')}.`,
        why: 'famiglio update only updates what the project already has.',
        next: `Add them with: ${parts.map((part) => part.add).join(', or ')}.`,
      });
    }

    // What stays needs a person, so a script must see it in the exit code.
    return results.every((result) => result.left.length === 0)
      ? EXIT.ok
      : EXIT.problem;
  },
};
