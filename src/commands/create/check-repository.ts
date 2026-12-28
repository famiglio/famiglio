/**
 * @file Checks that the name of the new repository is free on GitHub.
 */

import type { CommandContext } from '../../core/args/command-context.ts';
import { Problem } from '../../core/errors/problem.ts';
import { run } from '../../core/process/run.ts';

/**
 * Checks that a repository does not exist on GitHub. The old name of a renamed
 * repository counts as taken, because its links still work.
 * @param repository - The repository, such as `luna/moon`.
 * @param context - The environment.
 * @throws {Problem} When it exists, or GitHub does not say.
 */
export async function checkRepository(
  repository: string,
  context: CommandContext,
): Promise<void> {
  const result = await run(
    'gh',
    ['api', `repos/${repository}`, '--jq', '.html_url'],
    { env: context.env },
  );

  if (result.code === 0) {
    throw new Problem({
      what: `${repository} exists on GitHub already.`,
      why: `It is at ${result.stdout.trim()}, and famiglio never changes a repository that exists.`,
      next: 'Choose another folder name or --owner, or leave out --github.',
    });
  }

  // Only this answer says that the name is free. Any other one is a failure.
  if (!result.stderr.includes('HTTP 404')) {
    throw new Problem({
      what: `GitHub did not say if ${repository} exists.`,
      why: result.stderr.trim() || 'gh printed no reason.',
      next: 'Fix what it says, then run the command again. Or leave out --github.',
    });
  }
}
