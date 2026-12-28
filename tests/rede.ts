/**
 * @file A fake rede for the tests: npm answers with its version, and Git
 *   clones a local repository in place of the one on GitHub.
 */

import { createHash } from 'node:crypto';
import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { vi } from 'vitest';

import { runOrFail } from '../src/core/process/run-or-fail.ts';

/**
 * The kinds of project of each fake standard, by name.
 */
const KINDS: Record<string, string[]> = {
  'git-commits': ['all'],
  secrets: ['all'],
  python: ['python'],
  testing: ['node', 'python'],
  monorepos: ['monorepo'],
  accessibility: ['web'],
};

/**
 * Publishes a version of the fake rede.
 * @param root - The folder with the repository and the `.gitconfig`.
 * @param env - The environment, for Git.
 * @param version - The version to publish.
 * @param texts - The texts that are not the default ones, by name.
 */
export async function publishRede(
  root: string,
  env: NodeJS.ProcessEnv,
  version: string,
  texts: Record<string, string> = {},
): Promise<void> {
  const folder = path.join(root, 'rede');
  const git = async (...args: string[]): Promise<string> =>
    runOrFail('git', args, { cwd: folder, env });
  const standards = Object.entries(KINDS).map(([name, appliesTo]) => {
    const text = texts[name] ?? defaultText(name);
    const sha256 = createHash('sha256').update(text).digest('hex');

    return { name, title: `The ${name}`, appliesTo, sha256, text };
  });

  await mkdir(path.join(folder, 'standards'), { recursive: true });

  for (const { name, text } of standards) {
    await writeFile(path.join(folder, `standards/${name}.md`), text);
  }

  await writeFile(
    path.join(folder, 'standards/index.json'),
    JSON.stringify({
      version,
      standards: standards.map(({ text: _text, ...entry }) => entry),
    }),
  );
  await git('init', '--quiet');
  await git('add', '--all');
  await git('commit', '--quiet', '--message', version);
  await git('tag', `v${version}`);
  answerNpm(Response.json({ version }));
}

/**
 * Makes Git use the fake rede in place of the one on GitHub.
 * @param root - The folder with the repository and the `.gitconfig`.
 */
export async function useFakeRede(root: string): Promise<void> {
  const url = pathToFileURL(path.join(root, 'rede')).href;

  await appendFile(
    path.join(root, '.gitconfig'),
    `[url "${url}"]\n\tinsteadOf = https://github.com/famiglio/rede\n`,
  );
}

/**
 * Sets the answer of npm, for every request of the test.
 * @param response - What `fetch` gives back, as a new copy each time.
 */
export function answerNpm(response: Response): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => response.clone()),
  );
}

/**
 * Writes the default text of a fake standard.
 * @param name - The name of the standard.
 * @returns The text. `git-commits` links to `testing`.
 */
export function defaultText(name: string): string {
  const link =
    name === 'git-commits' ? '\nSee [tests](testing.md#a-rule).\n' : '';

  return `# ${name}\n${link}`;
}
