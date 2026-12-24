/**
 * @file Sends the request to npm, and tries again when the connection fails.
 */

/**
 * Where npm says which version of rede is the latest.
 */
const LATEST_URL = 'https://registry.npmjs.org/@famiglio/rede/latest';

/**
 * How long to wait for npm, in milliseconds.
 */
const TIMEOUT = 15_000;

/**
 * How many times to try, when the connection fails.
 */
const ATTEMPTS = 3;

/**
 * Sends the request to npm, and tries again when the connection fails.
 * @param attempt - The number of this try, from 1.
 * @returns The answer of npm, with any status.
 */
export async function fetchLatest(attempt = 1): Promise<Response> {
  try {
    return await fetch(LATEST_URL, { signal: AbortSignal.timeout(TIMEOUT) });
  } catch (error) {
    if (attempt >= ATTEMPTS) {
      throw error;
    }

    return fetchLatest(attempt + 1);
  }
}
