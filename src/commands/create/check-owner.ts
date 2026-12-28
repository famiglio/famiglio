/**
 * @file Checks that the person can create a repository for the owner.
 */

import type { CommandContext } from '../../core/args/command-context.ts';
import { Problem } from '../../core/errors/problem.ts';
import { isRecord } from '../../core/json/is-record.ts';
import { parseJson } from '../../core/json/parse-json.ts';
import { run } from '../../core/process/run.ts';

/**
 * One request that says if the owner exists, and if the person can create
 * repositories there.
 */
const QUERY =
  'query($login: String!) { repositoryOwner(login: $login) { __typename ... on Organization { viewerCanCreateRepositories } ... on User { isViewer } } }';

/**
 * Checks that the owner exists on GitHub, and that the person can create
 * repositories there. GitHub does not say if an organization allows only
 * private or only public ones: that can still fail at the creation.
 * @param owner - The GitHub user or organization.
 * @param context - The environment.
 * @throws {Problem} When the owner cannot get the repository, or GitHub does
 *   not say.
 */
export async function checkOwner(
  owner: string,
  context: CommandContext,
): Promise<void> {
  const result = await run(
    'gh',
    ['api', 'graphql', '-f', `login=${owner}`, '-f', `query=${QUERY}`],
    { env: context.env },
  );
  const data = result.code === 0 ? parseJson(result.stdout)?.['data'] : null;
  const found = isRecord(data) ? data['repositoryOwner'] : undefined;

  // GitHub answers null for an owner that does not exist. Without an answer
  // that we know, stop: it is better than half a project.
  if (found !== null && !isRecord(found)) {
    throw new Problem({
      what: `GitHub did not say if you can create repositories for ${owner}.`,
      why: result.stderr.trim() || 'Its answer is not one that famiglio knows.',
      next: 'Fix what it says, then run the command again. Or leave out --github.',
    });
  }

  if (
    found?.['viewerCanCreateRepositories'] === true ||
    found?.['isViewer'] === true
  ) {
    return;
  }

  // Say which of the three cases it is.
  let why = 'It is another user, and only they can create repositories there.';

  if (found === null) {
    why = 'GitHub has no user or organization with this name.';
  } else if (found['__typename'] === 'Organization') {
    why = 'The organization does not let you create repositories.';
  }

  throw new Problem({
    what: `You cannot create a repository for ${owner} on GitHub.`,
    why,
    next: 'Give another --owner, or leave out --github.',
  });
}
