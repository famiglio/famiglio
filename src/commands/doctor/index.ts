/**
 * @file `famiglio doctor`: shows what is missing, old or edited in a project,
 *   with the command that fixes it. It changes nothing.
 */

import type { Command } from '../../core/args/command.ts';
import { diagnose } from '../../core/doctor/diagnose.ts';
import { EXIT } from '../../core/errors/exit.ts';
import { UsageError } from '../../core/errors/usage-error.ts';
import { checkPrograms } from '../../core/process/check-programs.ts';
import { projectFolder } from '../../core/project/project-folder.ts';
import { TELEMETRY_NOTE } from '../../core/skills/telemetry-note.ts';
import { reportFindings } from './report-findings.ts';

/**
 * The version of the JSON result. It changes when a script that reads the
 * result could break.
 */
const SCHEMA_VERSION = 1;

/**
 * The `doctor` command.
 */
export const doctor: Command = {
  name: 'doctor',
  args: '',
  summary: 'Show what is missing or old, and change nothing',
  options: { json: { type: 'boolean' } },
  optionHelp: { json: 'Print the result as JSON, for scripts and agents' },
  note: `It exits with 1 when it finds a problem.\n${TELEMETRY_NOTE}`,
  async run({ positionals, values, usage }, context) {
    // 1. Check the command line and the programs.
    if (positionals.length > 0) {
      throw new UsageError('doctor takes no arguments.', usage);
    }

    await checkPrograms(
      [
        { program: 'git', why: 'to get the latest standards' },
        { program: 'npx', why: 'to check the skills' },
      ],
      context.settings.path,
    );

    // 2. Run all the checks on the project.
    const project = await projectFolder(context);
    const { output } = context;

    const findings = await output.during('Checking the project', async () =>
      diagnose(project, context.env),
    );
    const isOk = findings.every((finding) => finding.status === 'ok');

    // 3. Print the findings, for a script or for a person.
    output.result(
      values['json'] === true
        ? `${JSON.stringify({ version: SCHEMA_VERSION, ok: isOk, findings }, undefined, 2)}\n`
        : reportFindings(findings),
    );

    // A problem gives another exit code, so that CI can stop.
    return isOk ? EXIT.ok : EXIT.problem;
  },
};
