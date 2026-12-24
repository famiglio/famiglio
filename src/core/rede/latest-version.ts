/**
 * @file Asks npm for the latest version of rede.
 */

import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';

import { Problem } from '../errors/problem.ts';
import { isRecord } from '../json/is-record.ts';
import { explainFetchError } from './explain-fetch-error.ts';
import { fetchLatest } from './fetch-latest.ts';
import { wrongRede } from './wrong-rede.ts';

/**
 * How long to wait for each address of npm, in milliseconds. The default of
 * Node.js is 250, and on a slow network every address fails.
 */
const ADDRESS_TIMEOUT = 3000;

const VERSION = /^\d+\.\d+\.\d+(?:-[0-9a-z.-]+)?$/i;

/**
 * Asks npm for the latest version of rede.
 * @returns The version, such as `0.37.0`.
 * @throws {Problem} When npm does not answer with a version.
 */
export async function latestVersion(): Promise<string> {
  // Give slow networks more time for each address.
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
      why: explainFetchError(error),
      next: 'Check your connection, then run the command again.',
      cause: error,
    });
  }

  // Take only the version from the answer, and check it.
  const version = isRecord(data) ? data['version'] : undefined;

  // The version goes in the name of a tag, so it must be only a version.
  if (typeof version !== 'string' || !VERSION.test(version)) {
    throw wrongRede('npm gave no valid version');
  }

  return version;
}
