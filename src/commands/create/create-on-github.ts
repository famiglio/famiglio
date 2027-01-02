/**
 * @file Creates the repository on GitHub, and pushes the first commit.
 */

import type { CommandContext } from '../../core/args/command-context.ts';
import { Problem } from '../../core/errors/problem.ts';
import { run } from '../../core/process/run.ts';
import type { Visibility } from './visibilities.ts';

/**
 * Creates the repository on GitHub, and pushes the first commit. It changes no
 * settings there.
 * @param repository - The repository, such as `luna/moon`.
 * @param visibility - Who can see it.
 * @param target - The folder of the project, with its first commit.
 * @param context - The environment and the output.
 * @throws {Problem} When it fails. The project on the computer is finished, so
 *   the error says how to continue from there.
 */
export async function createOnGithub(
  repository: string,
  visibility: Visibility,
  target: string,
  context: CommandContext,
): Promise<void> {
  const options = { cwd: target, env: context.env };
  const args = [
    'repo',
    'create',
    repository,
    `--${visibility}`,
    '--source=.',
    '--remote=origin',
    '--push',
  ];

  // gh also pushes, because it can log in where git alone cannot.
  const result = await context.output.during(
    `Creating ${repository} on GitHub`,
    async (onLine) => run('gh', args, { ...options, onLine }),
  );

  if (result.code === 0) {
    context.output.done(
      `${repository} is on GitHub, and is ${visibility}: https://github.com/${repository}`,
    );

    return;
  }

  // gh adds the remote after it creates the repository, so the remote says
  // which of the two steps failed.
  const remote = await run('git', ['remote', 'get-url', 'origin'], options);
  const isCreated = remote.code === 0;

  throw new Problem({
    what: isCreated
      ? `${repository} is on GitHub, but the push of the first commit failed.`
      : `gh could not create ${repository} on GitHub.`,
    why:
      result.stderr.trim() || result.stdout.trim() || 'gh printed no reason.',
    next: `The project in ${target} is finished: keep it. Fix the reason, then run there: ${
      isCreated ? 'git push --set-upstream origin main' : `gh ${args.join(' ')}`
    }`,
  });
}
