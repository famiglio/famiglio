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
import { askVisibility } from './ask-visibility.ts';
import { checkLogin } from './check-login.ts';
import { checkOwner } from './check-owner.ts';
import { checkRepository } from './check-repository.ts';
import { checkTarget } from './check-target.ts';
import type { CreateRequest } from './create-request.ts';
import { DEFAULT_SKILLS } from './default-skills.ts';
import { didConfirmPublic } from './did-confirm-public.ts';
import { neededPrograms } from './needed-programs.ts';
import { ownerFromGh } from './owner-from-gh.ts';
import { readSkills } from './read-skills.ts';
import { readTemplate } from './read-template.ts';
import { readTextOption } from './read-text-option.ts';
import { readVisibility } from './read-visibility.ts';
import { TEMPLATE_DETAILS } from './template-details.ts';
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
  const givenVisibility = readVisibility(values, usage);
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
      describe: (choice) => TEMPLATE_DETAILS[choice].summary,
      default: 'base',
    }));

  await checkPrograms(
    neededPrograms(
      template,
      shouldInstall,
      givenSkills?.length !== 0,
      givenVisibility !== undefined,
    ),
    context.settings.path,
  );

  if (givenVisibility !== undefined) {
    await checkLogin(context);
  }

  // 3. Ask for what the options do not say.
  // The user of gh is only the default: the project can be for an organization.
  const ghUser =
    givenOwner === undefined ? await ownerFromGh(context) : undefined;
  const owner = validateOwner(
    givenOwner ??
      (await prompter.text({
        message: 'GitHub user or organization',
        option: '--owner',
        ...(ghUser !== undefined && { default: ghUser }),
      })),
    usage,
  );

  // Without a person to ask, only the option creates something on GitHub.
  const canAsk = context.settings.interactive && values['yes'] !== true;
  const repository = `${owner}/${name}`;
  const visibility =
    givenVisibility ??
    (canAsk ? await askVisibility(repository, context, prompter) : undefined);

  if (visibility !== undefined) {
    await checkOwner(owner, context);
    await checkRepository(repository, context);
  }

  const description =
    readTextOption(values, 'description') ??
    (await prompter.text({
      message: 'Repository description, in one line',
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

  // Other people see a public repository at once, so a wrong key must not be
  // enough. The option needs no question: the person wrote it.
  const shouldPublish =
    visibility !== 'public' ||
    givenVisibility !== undefined ||
    (await didConfirmPublic(repository, prompter));
  const github = shouldPublish ? visibility : undefined;

  // 4. Before any file, so that a problem with the network leaves nothing.
  const rede =
    values['standards'] === true
      ? await context.output.during(
          'Getting the latest standards of rede',
          async () => downloadRede(context.env),
        )
      : undefined;

  return {
    rede,
    skills,
    target,
    name,
    template,
    // A line break would leave the line of the template.
    description: description.replaceAll(/\s+/g, ' ').trim(),
    owner,
    install: shouldInstall,
    github,
  };
}
