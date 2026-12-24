/**
 * @file Gets the standards of rede: the latest version from npm, and the files
 *   from the tag of that version. Everything is checked and read in memory
 *   before a command writes in the project.
 */

import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { Problem } from './errors.ts';
import { resolveInside } from './files.ts';
import { runOrFail } from './process.ts';

/**
 * Where npm says which version of rede is the latest.
 */
const LATEST_URL = 'https://registry.npmjs.org/@famiglio/rede/latest';

/**
 * The repository of rede.
 */
const REPOSITORY = 'https://github.com/famiglio/rede';

/**
 * How long to wait for npm, in milliseconds.
 */
const TIMEOUT = 15_000;

/**
 * How long to wait for each address of npm, in milliseconds. The default of
 * Node.js is 250, and on a slow network every address fails.
 */
const ADDRESS_TIMEOUT = 3000;

/**
 * How many times to try, when the connection fails.
 */
const ATTEMPTS = 3;

const VERSION = /^\d+\.\d+\.\d+(?:-[0-9a-z.-]+)?$/i;
const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TITLE = /^[^\n\r[\]]+$/;

/**
 * One standard of rede, with its text.
 */
export interface Standard {
  /**
   * The name, such as `git-commits`, which is also the name of its file.
   */
  name: string;
  /**
   * The title, such as "Git commits".
   */
  title: string;
  /**
   * The kinds of project that need it, such as `node`, or `all`.
   */
  appliesTo: string[];
  /**
   * The SHA-256 of the text.
   */
  sha256: string;
  /**
   * The text of the file, with LF line endings.
   */
  text: string;
}

/**
 * The standards of one version of rede.
 */
export interface Rede {
  /**
   * The version, such as `0.37.0`.
   */
  version: string;
  /**
   * The standards, in the order of their names.
   */
  standards: Standard[];
}

/**
 * Computes the hash of a text as rede does, with LF line endings, so that a
 * checkout on Windows gives the same result.
 * @param text - The text of a file.
 * @returns The SHA-256, in hexadecimal.
 */
export function hashText(text: string): string {
  return createHash('sha256')
    .update(text.replaceAll('\r\n', '\n'))
    .digest('hex');
}

/**
 * Downloads the standards of the latest version of rede.
 * @param env - The environment, for Git.
 * @returns The version and its standards.
 * @throws {Problem} When npm or GitHub do not answer, or a file is wrong.
 */
export async function downloadRede(env: NodeJS.ProcessEnv): Promise<Rede> {
  const version = await latestVersion();
  const folder = await mkdtemp(path.join(tmpdir(), 'famiglio-rede-'));

  try {
    await runOrFail(
      'git',
      [
        'clone',
        '--quiet',
        '--depth=1',
        `--branch=v${version}`,
        REPOSITORY,
        folder,
      ],
      // Without it, Git can wait for a password that nobody types.
      { env: { ...env, GIT_TERMINAL_PROMPT: '0' } },
    );

    return { version, standards: await readStandards(folder) };
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

/**
 * Asks npm for the latest version of rede.
 * @returns The version, such as `0.37.0`.
 * @throws {Problem} When npm does not answer with a version.
 */
async function latestVersion(): Promise<string> {
  setDefaultAutoSelectFamilyAttemptTimeout(ADDRESS_TIMEOUT);

  let data: unknown;

  try {
    const response = await fetchLatest();

    if (!response.ok) {
      throw new Error(`npm answered with the status ${response.status}`);
    }

    data = await response.json();
  } catch (error) {
    throw new Problem({
      what: 'npm did not say which version of rede is the latest.',
      why: explain(error),
      next: 'Check your connection, then run the command again.',
      cause: error,
    });
  }

  const version = isRecord(data) ? data['version'] : undefined;

  // The version goes in the name of a tag, so it must be only a version.
  if (typeof version !== 'string' || !VERSION.test(version)) {
    throw wrongRede('npm gave no valid version');
  }

  return version;
}

/**
 * Sends the request to npm, and tries again when the connection fails.
 * @param attempt - The number of this try, from 1.
 * @returns The answer of npm, with any status.
 */
async function fetchLatest(attempt = 1): Promise<Response> {
  try {
    return await fetch(LATEST_URL, { signal: AbortSignal.timeout(TIMEOUT) });
  } catch (error) {
    if (attempt >= ATTEMPTS) {
      throw error;
    }

    return fetchLatest(attempt + 1);
  }
}

/**
 * Says why a request failed. `fetch` only says "fetch failed", and keeps the
 * reason in the cause.
 * @param error - The error of the request.
 * @returns The message, with the reason when there is one.
 */
function explain(error: unknown): string {
  if (!(error instanceof Error)) {
    return String(error);
  }

  return error.cause instanceof Error && error.cause.message !== ''
    ? `${error.message}: ${error.cause.message}`
    : error.message;
}

/**
 * Reads the index of the standards and their files.
 * @param folder - The folder with a copy of rede.
 * @returns The standards, with a text that matches its hash.
 */
async function readStandards(folder: string): Promise<Standard[]> {
  const index: unknown = JSON.parse(
    await readFile(path.join(folder, 'standards/index.json'), 'utf8'),
  );
  const entries = isRecord(index) ? index['standards'] : undefined;

  if (!Array.isArray(entries) || entries.length === 0) {
    throw wrongRede('the index has no standards');
  }

  const standards: Standard[] = [];

  for (const entry of entries as unknown[]) {
    const { name, title, appliesTo, sha256 } = isRecord(entry) ? entry : {};

    if (
      typeof name !== 'string' ||
      typeof title !== 'string' ||
      typeof sha256 !== 'string' ||
      !NAME.test(name) ||
      !TITLE.test(title) ||
      !isTextList(appliesTo)
    ) {
      throw wrongRede('the index has a standard with a wrong or missing field');
    }

    const file = resolveInside(folder, `standards/${name}.md`);
    const source = await readFile(file, 'utf8');
    const text = source.replaceAll('\r\n', '\n');

    if (hashText(text) !== sha256) {
      throw wrongRede(`the text of ${name} does not match its hash`);
    }

    standards.push({ name, title, appliesTo, sha256, text });
  }

  return standards;
}

/**
 * Makes the problem of a version of rede that famiglio cannot use.
 * @param why - What is wrong in it.
 * @returns The problem.
 */
function wrongRede(why: string): Problem {
  return new Problem({
    what: 'famiglio cannot use the latest version of rede.',
    why: `In it, ${why}.`,
    next: 'Update famiglio. If it is the latest version, report it at https://github.com/famiglio/famiglio/issues.',
  });
}

/**
 * Checks that a value is an object with keys.
 * @param value - The value to check.
 * @returns True for an object that is not a list.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Checks that a value is a list of texts.
 * @param value - The value to check.
 * @returns True for a list with only texts.
 */
function isTextList(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === 'string')
  );
}
