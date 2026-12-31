/**
 * @file Creates the project: the files, the standards, the skills, the tools,
 *   the checks and the first commit.
 */

import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';

import type { CommandContext } from '../../core/args/command-context.ts';
import { Problem } from '../../core/errors/problem.ts';
import { folderState } from '../../core/files/folder-state.ts';
import type { Program } from '../../core/process/programs.ts';
import { runOrFail } from '../../core/process/run-or-fail.ts';
import { installSkills } from '../../core/skills/install-skills.ts';
import { addStandards } from '../../core/standards/add-standards.ts';
import { chooseStandards } from '../../core/standards/choose-standards.ts';
import { writeTemplate } from '../../core/template/write-template.ts';
import type { CreateRequest } from './create-request.ts';
import { gitSetting } from './git-setting.ts';
import { TEMPLATE_DETAILS } from './template-details.ts';
import { withLeftovers } from './with-leftovers.ts';

/**
 * The message of the first commit.
 */
const COMMIT_MESSAGE = 'chore: create the project with famiglio';

/**
 * Creates the project. The Git name and email are checked in the new
 * repository, because the settings of Git can depend on its folder. When one
 * is missing, nothing stays behind.
 * @param request - What to create.
 * @param context - The environment and the output.
 * @throws {Problem} When a step fails, with what is left in the folder.
 */
export async function createProject(
  request: CreateRequest,
  context: CommandContext,
): Promise<void> {
  const { target, name } = request;
  const { output } = context;
  const { kinds, checks, installer } = TEMPLATE_DETAILS[request.template];

  // Remember if the folder is ours, to know what to delete after a failure.
  const isNew = (await folderState(target)) === 'missing';

  // Every program runs in the new project.
  const start = async (
    program: Program,
    args: string[],
    onLine?: (line: string) => void,
  ): Promise<string> =>
    runOrFail(program, args, { cwd: target, env: context.env, onLine });

  await mkdir(target, { recursive: true });

  try {
    // 1. Make the repository, and read who the author is.
    await start('git', ['init', '--initial-branch=main']);

    const author = await gitSetting('user.name', target, context);
    const email = await gitSetting('user.email', target, context);

    if (author === undefined || email === undefined) {
      // Leave the computer as it was before the command.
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

    // 2. Write the files of the template.
    output.step(`Writing the files of ${name}, for ${request.owner}`);
    await writeTemplate(request.template, target, {
      name,
      description: request.description,
      owner: request.owner,
      author,
      year: String(new Date().getFullYear()),
    });

    // 3. Add the standards, unless the person said no.
    if (request.rede !== undefined) {
      const { rede } = request;

      await addStandards(
        target,
        rede,
        chooseStandards(rede, [], kinds, ''),
        false,
      );
    }

    // 4. Add the agent skills.
    for (const source of request.skills) {
      await output.during(`Adding the skills of ${source}`, async (onLine) =>
        installSkills(source, target, context.env, [], onLine),
      );
    }

    // 5. Install the tools, which also writes the lock files.
    if (request.install) {
      await output.during(
        'Installing the tools: it can take a minute',
        async (onLine) => {
          // In CI, pnpm refuses to write the lock file that is still missing.
          await start('pnpm', ['install', '--no-frozen-lockfile'], onLine);

          if (installer !== undefined) {
            await start(installer.program, [...installer.args], onLine);
          }
        },
      );
    }

    // 6. Run the checks, so that the first commit is one that passes them.
    if (request.install && checks.length > 0) {
      await output.during(
        'Running the checks of the project',
        async (onLine) => {
          for (const check of checks) {
            await start('pnpm', ['run', check], onLine);
          }
        },
      );
    }

    // 7. Commit everything, so that the project starts clean.
    await output.during('Making the first commit', async (onLine) => {
      await start('git', ['add', '--all'], onLine);
      await start('git', ['commit', '--message', COMMIT_MESSAGE], onLine);
    });
  } catch (error) {
    throw await withLeftovers(error, target);
  }

  output.done(`${name} is ready in ${target}`);

  if (request.install) {
    return;
  }

  const installs = ['pnpm install'];

  if (installer !== undefined) {
    installs.push([installer.program, ...installer.args].join(' '));
  }

  output.warn(
    `the tools are not installed. Run ${installs.join(' and ')} in the project, and commit the lock files: the checks on GitHub need them.`,
  );

  if (checks.length > 0) {
    output.warn(
      `the checks did not run. After the install, run ${checks.map((check) => `pnpm ${check}`).join(', ')}.`,
    );
  }
}
