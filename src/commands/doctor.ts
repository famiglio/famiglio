/**
 * @file `famiglio doctor`: shows what is missing, old or edited in a project,
 *   with the command that fixes it. It changes nothing.
 */

import type { Command } from '../core/args.ts';
import { diagnose, type Finding } from '../core/doctor.ts';
import { EXIT, UsageError } from '../core/errors.ts';
import { checkPrograms } from '../core/process.ts';
import { projectFolder } from '../core/project.ts';
import { TELEMETRY_NOTE } from '../core/skills.ts';

/**
 * The version of the JSON result. It changes when a script that reads the
 * result could break.
 */
const SCHEMA_VERSION = 1;

/**
 * The titles of the parts, for a person.
 */
const TITLES: Record<Finding['part'], string> = {
  standards: 'Standards of rede',
  skills: 'Agent skills',
  plugin: 'Claude Code plugin',
  versions: 'Node.js and pnpm',
};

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

    const project = await projectFolder(context);
    const { output } = context;

    output.step('Checking the project');

    const findings = await diagnose(project, context.env);
    const isOk = findings.every((finding) => finding.status === 'ok');

    output.result(
      values['json'] === true
        ? `${JSON.stringify({ version: SCHEMA_VERSION, ok: isOk, findings }, undefined, 2)}\n`
        : report(findings),
    );

    return isOk ? EXIT.ok : EXIT.problem;
  },
};

/**
 * Writes the result for a person: one line for what is well in each part, and
 * two for each problem.
 * @param findings - What the checks found.
 * @returns The text.
 */
function report(findings: readonly Finding[]): string {
  const lines: string[] = [];

  for (const [part, title] of Object.entries(TITLES)) {
    const all = findings.filter((finding) => finding.part === part);
    const problems = all.filter((finding) => finding.status !== 'ok');
    const okCount = all.length - problems.length;

    lines.push(title);

    if (okCount > 0) {
      const [only] = all;

      lines.push(
        only !== undefined && all.length === 1
          ? `  ok: ${only.message}`
          : `  ok: ${okCount} up to date`,
      );
    }

    for (const { name, status, message, fix } of problems) {
      lines.push(`  ${status}: ${name === null ? '' : `${name}. `}${message}`);

      if (fix !== null) {
        lines.push(`    Fix: ${fix}`);
      }
    }
  }

  const count = findings.filter((finding) => finding.status !== 'ok').length;

  lines.push(
    '',
    count === 0
      ? 'No problems.'
      : `${count} ${count === 1 ? 'problem' : 'problems'}.`,
    '',
  );

  return lines.join('\n');
}
