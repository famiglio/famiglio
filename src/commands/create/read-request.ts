/**
 * @file Finds out what the person wants to create, from the options, the
 *   defaults and the questions. It writes nothing.
 */

import path from 'node:path';

import type { CommandContext } from '../../core/args/command-context.ts';
import type { CommandInput } from '../../core/args/command-input.ts';
import { checkPrograms } from '../../core/process/check-programs.ts';
import type { Prompter } from '../../core/prompt/prompter.ts';
import { downloadRede } from '../../core/rede/download-rede.ts';
import { SKILLS } from '../../core/skills/skill-sources.ts';
import { validateOwner } from '../../core/validate/validate-owner.ts';
import { validateProjectName } from '../../core/validate/validate-project-name.ts';
import { checkTarget } from './check-target.ts';
import type { CreateRequest } from './create-request.ts';
import { DEFAULT_SKILLS } from './default-skills.ts';
import { neededPrograms } from './needed-programs.ts';
import { ownerFromGh } from './owner-from-gh.ts';
import { readSkills } from './read-skills.ts';
import { readTemplate } from './read-template.ts';
import { readTextOption } from './read-text-option.ts';
import { type TemplateName, TEMPLATES } from './templates.ts';

/**
 * Reads the request, and checks each answer.
 * @param input - The arguments and the options.
 * @param context - The environment and the output.
 * @param prompter - It asks for what is missing.
 * @returns What to create.
 * @throws {UsageError | Problem} When an answer is wrong, or something that
 *   famiglio needs is missing.
 */
export async function readRequest(
  input: CommandInput,
  context: CommandContext,
  prompter: Prompter,
): Promise<CreateRequest> {
  const { positionals, values, usage } = input;
  const givenTemplate = readTemplate(values, usage);
  const shouldInstall = values['install'] === true;

  // 1. The folder, which also gives the name of the project.
  const folder =
    positionals[0] ??
    (await prompter.text({
      message: 'Folder of the new project',
      option: '<folder>',
    }));
  const target = path.resolve(context.cwd, folder);
  const name = validateProjectName(path.basename(target), usage);
  const givenOwner = readTextOption(values, 'owner');

  if (givenOwner !== undefined) {
    validateOwner(givenOwner, usage);
  }

  // A wrong name must fail before any question or work.
  const givenSkills = readSkills(readTextOption(values, 'skills'), usage);

  // 2. Check the folder and the programs, before the other questions. The
  // template says which programs.
  await checkTarget(target);

  const template =
    givenTemplate ??
    (await prompter.choose<TemplateName>({
      message: 'Template of the project',
      option: '--template',
      choices: TEMPLATES,
      default: 'base',
    }));

  await checkPrograms(
    neededPrograms(template, shouldInstall, givenSkills?.length !== 0),
    context.settings.path,
  );

  // 3. Ask for what the options do not say.
  const owner =
    givenOwner ??
    (await ownerFromGh(context)) ??
    (await prompter.text({
      message: 'GitHub user or organization',
      option: '--owner',
    }));
  const description =
    readTextOption(values, 'description') ??
    (await prompter.text({
      message: 'What the project is, in one line',
      option: '--description',
      default: `The ${name} project.`,
    }));

  const skills =
    givenSkills ??
    readSkills(
      await prompter.text({
        message: `Agent skills to add: ${SKILLS.join(', ')}, or none`,
        option: '--skills',
        default: DEFAULT_SKILLS,
      }),
      usage,
    ) ??
    [];

  // 4. Before any file, so that a problem with the network leaves nothing.
  if (values['standards'] === true) {
    context.output.step('Getting the latest standards of rede');
  }

  const rede =
    values['standards'] === true ? await downloadRede(context.env) : undefined;

  return {
    rede,
    skills,
    target,
    name,
    template,
    // A line break would leave the line of the template.
    description: description.replaceAll(/\s+/g, ' ').trim(),
    owner: validateOwner(owner, usage),
    install: shouldInstall,
  };
}
