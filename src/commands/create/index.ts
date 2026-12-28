/**
 * @file `famiglio create`: reads the options, asks for what is missing, and
 *   creates the project.
 */

import type { Command } from '../../core/args/command.ts';
import { EXIT } from '../../core/errors/exit.ts';
import { UsageError } from '../../core/errors/usage-error.ts';
import { createPrompter } from '../../core/prompt/create-prompter.ts';
import { SKILLS } from '../../core/skills/skill-sources.ts';
import { TELEMETRY_NOTE } from '../../core/skills/telemetry-note.ts';
import { createOnGithub } from './create-on-github.ts';
import { createProject } from './create-project.ts';
import { DEFAULT_SKILLS } from './default-skills.ts';
import { readRequest } from './read-request.ts';
import { TEMPLATES } from './templates.ts';
import { VISIBILITIES } from './visibilities.ts';

/**
 * The `create` command.
 */
export const create: Command = {
  name: 'create',
  args: '<folder>',
  summary: 'Create a new project',
  options: {
    template: { type: 'string', short: 't' },
    description: { type: 'string', short: 'd' },
    owner: { type: 'string', short: 'o' },
    standards: { type: 'boolean', default: true },
    skills: { type: 'string' },
    install: { type: 'boolean', default: true },
    github: { type: 'string' },
    yes: { type: 'boolean', short: 'y' },
  },
  optionHelp: {
    template: `The template: ${TEMPLATES.join(', ')} (default: base)`,
    description: 'What the project is, in one line',
    owner: 'The GitHub user or organization (default: your user in gh)',
    standards: 'Do not add the standards of rede',
    skills: `The agent skills to add: ${SKILLS.join(', ')}, or none (default: ${DEFAULT_SKILLS.replaceAll(' ', ',')})`,
    install: 'Do not install the tools of the project',
    github: `Create the repository on GitHub too, and push: ${VISIBILITIES.join(' or ')}`,
    yes: 'Take every default, and ask nothing',
  },
  note: TELEMETRY_NOTE,
  async run(input, context) {
    const { positionals, values, usage } = input;

    if (positionals.length > 1) {
      throw new UsageError('create takes only one folder.', usage);
    }

    const prompter = createPrompter({
      input: context.stdin,
      output: context.stderr,
      interactive: context.settings.interactive,
      yes: values['yes'] === true,
      usage,
    });

    // Find out everything first, and write only after that.
    try {
      const request = await readRequest(input, context, prompter);

      await createProject(request, context);

      // Only after the first commit, so that GitHub never gets half a project.
      if (request.github !== undefined) {
        await createOnGithub(
          `${request.owner}/${request.name}`,
          request.github,
          request.target,
          context,
        );
      }
    } finally {
      prompter.close();
    }

    return EXIT.ok;
  },
};
