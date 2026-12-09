/**
 * @file Resolves the repository root commit cross-platform and runs
 * `coderabbit review --base-commit <root>`, forwarding any extra arguments.
 */

import { spawnSync } from 'node:child_process';

/**
 * Runs Git with arguments and returns its standard output.
 */
export type GitRunner = (args: string[]) => string;

/**
Runs Git in the current folder and returns its trimmed stdout.
@param args Git arguments.
@returns Trimmed standard output.
*/
function defaultRunGit(args: string[]): string {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  if (result.error !== undefined) {
    throw new Error(`Cannot run git: ${result.error.message}. Install Git.`, {
      cause: result.error,
    });
  }
  if (result.status !== 0) {
    throw new Error(result.stderr.trim() || `git ${args.join(' ')} failed.`);
  }
  return result.stdout.trim();
}

/**
 * Finds the unique root commit SHA reachable from HEAD.
 * @param runGit Optional Git runner override for testing.
 * @returns The root commit SHA.
 */
export function resolveRootCommit(runGit: GitRunner = defaultRunGit): string {
  const output = runGit(['rev-list', '--max-parents=0', 'HEAD']);
  const roots = output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '');
  if (roots.length === 0) {
    throw new Error(
      'Could not find a root commit for HEAD. Create an initial commit first.',
    );
  }
  if (roots.length > 1) {
    throw new Error(
      `Found multiple root commits (${roots.join(', ')}). Run coderabbit review --base-commit <sha> explicitly.`,
    );
  }
  return roots[0];
}

/**
 * Runs `coderabbit review` against the repository root commit.
 * @param args Extra CLI arguments forwarded to `coderabbit review`.
 */
export function main(args: string[] = process.argv.slice(2)): void {
  try {
    const rootCommit = resolveRootCommit();
    const result = spawnSync(
      'coderabbit',
      ['review', '--base-commit', rootCommit, ...args],
      { stdio: 'inherit' },
    );
    if (result.error !== undefined) {
      throw new Error(
        `Cannot run coderabbit: ${result.error.message}. Install the CodeRabbit CLI from https://docs.coderabbit.ai/cli.`,
        { cause: result.error },
      );
    }
    if (result.signal !== null) {
      throw new Error(`coderabbit exited due to signal ${result.signal}.`);
    }
    if (result.status !== null && result.status !== 0) {
      process.exitCode = result.status;
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    process.exitCode = 1;
  }
}

if (import.meta.main) main();
