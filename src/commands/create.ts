/**
 * @file `famiglio create`: makes a project from a template in a new folder,
 *   adds the standards of rede and the agent skills, installs the tools, and
 *   makes the first commit.
 */

import { mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';

import type { Command, CommandContext, OptionValues } from '../core/args.ts';
import { EXIT, Problem, UsageError } from '../core/errors.ts';
import { folderState } from '../core/files.ts';
import {
  checkPrograms,
  findProgram,
  type Need,
  type Program,
  run,
  runOrFail,
} from '../core/process.ts';
import { createPrompter } from '../core/prompt.ts';
import { downloadRede, type Rede } from '../core/rede.ts';
import {
  installSkills,
  parseSkills,
  SKILLS,
  type SkillSource,
  TELEMETRY_NOTE,
} from '../core/skills.ts';
import { addStandards } from '../core/standards.ts';
import { writeTemplate } from '../core/template.ts';
import { validateOwner, validateProjectName } from '../core/validate.ts';
import { chooseStandards } from './add.ts';

/**
 * The templates that `create` knows.
 */
const TEMPLATES = ['base'] as const;

/**
 * The skills that a project gets when nobody chooses: the ones of the tools
 * that the template uses.
 */
const DEFAULT_SKILLS = 'rites cantrips spellbook';

/**
 * The message of the first commit.
 */
const COMMIT_MESSAGE = 'chore: create the project with famiglio';

/**
 * What the person wants to create.
 */
interface Request {
  /**
   * The absolute path of the new folder.
   */
  target: string;
  /**
   * The name of the project, from its folder.
   */
  name: string;
  /**
   * The template to use.
   */
  template: string;
  /**
   * What the project is, in one line.
   */
  description: string;
  /**
   * The GitHub user or organization that owns the project.
   */
  owner: string;
  /**
   * The standards to add, or undefined to add none.
   */
  rede: Rede | undefined;
  /**
   * The tools that give their agent skills to the project.
   */
  skills: SkillSource[];
  /**
   * True to install the tools of the project.
   */
  install: boolean;
}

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
    yes: { type: 'boolean', short: 'y' },
  },
  optionHelp: {
    template: `The template: ${TEMPLATES.join(', ')} (default: base)`,
    description: 'What the project is, in one line',
    owner: 'The GitHub user or organization (default: your user in gh)',
    standards: 'Do not add the standards of rede',
    skills: `The agent skills to add: ${SKILLS.join(', ')}, or none (default: ${DEFAULT_SKILLS.replaceAll(' ', ',')})`,
    install: 'Do not install the tools of the project',
    yes: 'Take every default, and ask nothing',
  },
  note: TELEMETRY_NOTE,
  async run({ positionals, values, usage }, context) {
    if (positionals.length > 1) {
      throw new UsageError('create takes only one folder.', usage);
    }

    const template = readTemplate(values, usage);
    const shouldInstall = values['install'] === true;
    const prompter = createPrompter({
      input: context.stdin,
      output: context.stderr,
      interactive: context.settings.interactive,
      yes: values['yes'] === true,
      usage,
    });

    try {
      const folder =
        positionals[0] ??
        (await prompter.text({
          message: 'Folder of the new project',
          option: '<folder>',
        }));
      const target = path.resolve(context.cwd, folder);
      const name = validateProjectName(path.basename(target), usage);
      const givenOwner = readText(values, 'owner');

      if (givenOwner !== undefined) {
        validateOwner(givenOwner, usage);
      }

      // A wrong name must fail before any question or work.
      const givenSkills = readSkills(readText(values, 'skills'), usage);

      await checkTarget(target);
      await checkPrograms(
        neededPrograms(shouldInstall, givenSkills?.length !== 0),
        context.settings.path,
      );

      const owner =
        givenOwner ??
        (await ownerFromGh(context)) ??
        (await prompter.text({
          message: 'GitHub user or organization',
          option: '--owner',
        }));
      const description =
        readText(values, 'description') ??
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

      // Before any file, so that a problem with the network leaves nothing.
      if (values['standards'] === true) {
        context.output.step('Getting the latest standards of rede');
      }

      const rede =
        values['standards'] === true
          ? await downloadRede(context.env)
          : undefined;

      await createProject(
        {
          rede,
          skills,
          target,
          name,
          template,
          // A line break would leave the line of the template.
          description: description.replaceAll(/\s+/g, ' ').trim(),
          owner: validateOwner(owner, usage),
          install: shouldInstall,
        },
        context,
      );
    } finally {
      prompter.close();
    }

    return EXIT.ok;
  },
};

/**
 * Lists the programs that `create` needs.
 * @param shouldInstall - True to install the tools of the project.
 * @param canAddSkills - False when the person wants no skills.
 * @returns The programs, and why.
 */
function neededPrograms(shouldInstall: boolean, canAddSkills: boolean): Need[] {
  const needs: Need[] = [{ program: 'git', why: 'to make the first commit' }];

  if (shouldInstall) {
    needs.push({ program: 'pnpm', why: 'to install the tools' });
  }

  if (canAddSkills) {
    needs.push({ program: 'npx', why: 'to get the agent skills' });
  }

  return needs;
}

/**
 * Reads the names of the skills, where `none` means no skills.
 * @param text - What the person typed, if anything.
 * @param usage - The usage of the command, for the error.
 * @returns The tools, or undefined when the person typed nothing.
 */
function readSkills(
  text: string | undefined,
  usage: string,
): SkillSource[] | undefined {
  if (text === undefined) {
    return undefined;
  }

  return text.trim() === 'none' ? [] : parseSkills(text, usage);
}

/**
 * Reads the text of an option.
 * @param values - The values of the options.
 * @param name - The name of the option.
 * @returns The text, or undefined when the option is missing or empty.
 */
function readText(values: OptionValues, name: string): string | undefined {
  const value = values[name];

  return typeof value === 'string' && value.trim() ? value : undefined;
}

/**
 * Reads the name of the template.
 * @param values - The values of the options.
 * @param usage - The usage of the command, for the error.
 * @returns The name of a template that exists.
 * @throws {UsageError} When there is no template with this name.
 */
function readTemplate(values: OptionValues, usage: string): string {
  const name = values['template'] ?? 'base';
  const template = TEMPLATES.find((known) => known === name);

  if (template === undefined) {
    throw new UsageError(
      `"${String(name)}" is not a template. Use one of: ${TEMPLATES.join(', ')}.`,
      usage,
    );
  }

  return template;
}

/**
 * Checks that the project can go in the folder: it is new, or empty.
 * @param target - The absolute path of the folder.
 * @throws {Problem} When something is there already.
 */
async function checkTarget(target: string): Promise<void> {
  const state = await folderState(target);

  if (state === 'has-files' || state === 'not-a-folder') {
    throw new Problem({
      what: `${target} ${state === 'has-files' ? 'has files in it' : 'is not a folder'}.`,
      why: 'famiglio creates a project only in a new or empty folder, so that it never replaces your files.',
      next: 'Choose another folder.',
    });
  }
}

/**
 * Asks `gh` who is logged in.
 * @param context - The environment and the folders of the programs.
 * @returns The GitHub user, or undefined when `gh` is missing, logged out or
 *   offline.
 */
async function ownerFromGh(
  context: CommandContext,
): Promise<string | undefined> {
  if ((await findProgram('gh', context.settings.path)) === undefined) {
    return undefined;
  }

  const result = await run('gh', ['api', 'user', '--jq', '.login'], {
    env: context.env,
  });
  const login = result.stdout.trim();

  return login !== '' && result.code === 0 ? login : undefined;
}

/**
 * Creates the project. The Git name and email are checked in the new
 * repository, because the settings of Git can depend on its folder. When one
 * is missing, nothing stays behind.
 * @param request - What to create.
 * @param context - The environment and the output.
 * @throws {Problem} When a step fails, with what is left in the folder.
 */
async function createProject(
  request: Request,
  context: CommandContext,
): Promise<void> {
  const { target, name } = request;
  const { output } = context;
  const isNew = (await folderState(target)) === 'missing';
  const start = async (program: Program, args: string[]): Promise<string> =>
    runOrFail(program, args, { cwd: target, env: context.env });

  await mkdir(target, { recursive: true });

  try {
    await start('git', ['init', '--initial-branch=main']);

    const author = await gitSetting('user.name', target, context);
    const email = await gitSetting('user.email', target, context);

    if (author === undefined || email === undefined) {
      await rm(isNew ? target : path.join(target, '.git'), {
        recursive: true,
        force: true,
      });

      throw new Problem({
        what: 'Git does not know your name and email.',
        why: 'The first commit and the license need them.',
        next: 'Run git config --global user.name "<name>" and git config --global user.email "<email>", then run the command again.',
      });
    }

    output.step(`Writing the files of ${name}, for ${request.owner}`);
    await writeTemplate(request.template, target, {
      name,
      description: request.description,
      owner: request.owner,
      author,
      year: String(new Date().getFullYear()),
    });

    if (request.rede !== undefined) {
      const { rede } = request;

      // The base template has no language, so it needs only what is for all.
      await addStandards(
        target,
        rede,
        chooseStandards(rede, [], ['all'], ''),
        false,
      );
    }

    for (const source of request.skills) {
      output.step(`Adding the skills of ${source}`);
      await installSkills(source, target, context.env);
    }

    if (request.install) {
      output.step('Installing the tools: it can take a minute');
      // In CI, pnpm refuses to write the lock file that is still missing.
      await start('pnpm', ['install', '--no-frozen-lockfile']);
    }

    output.step('Making the first commit');
    await start('git', ['add', '--all']);
    await start('git', ['commit', '--message', COMMIT_MESSAGE]);
  } catch (error) {
    throw await withLeftovers(error, target);
  }

  output.done(`${name} is ready in ${target}`);

  if (!request.install) {
    output.warn(
      'the tools are not installed. Run pnpm install in the project, and commit pnpm-lock.yaml: the checks on GitHub need it.',
    );
  }
}

/**
 * Reads a setting of Git, as a repository sees it.
 * @param key - The name of the setting, such as `user.name`.
 * @param folder - The folder of the repository.
 * @param context - The environment.
 * @returns The value, or undefined when it is not set.
 */
async function gitSetting(
  key: string,
  folder: string,
  context: CommandContext,
): Promise<string | undefined> {
  const result = await run('git', ['config', '--get', key], {
    cwd: folder,
    env: context.env,
  });

  return result.stdout.trim() || undefined;
}

/**
 * Adds to an error what the command left in the folder.
 * @param error - The error that stopped the command.
 * @param target - The folder of the project.
 * @returns The same error when nothing is left, or a problem that lists it.
 */
async function withLeftovers(error: unknown, target: string): Promise<unknown> {
  const state = await folderState(target);

  if (state !== 'has-files') {
    return error;
  }

  const entries = await readdir(target);
  const message = error instanceof Error ? error.message : String(error);

  return new Problem({
    what: `The project is not finished: ${message}`,
    why: error instanceof Problem ? error.why : 'A step failed.',
    next: `${target} still has: ${entries.toSorted((a, b) => a.localeCompare(b)).join(', ')}. Fix the reason, delete them, and run the command again.`,
    cause: error,
  });
}
