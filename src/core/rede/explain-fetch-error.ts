/**
 * @file Says why a request failed.
 */

/**
 * Says why a request failed. `fetch` only says "fetch failed", and keeps the
 * reason in the cause.
 * @param error - The error of the request.
 * @returns The message, with the reason when there is one.
 */
export function explainFetchError(error: unknown): string {
  if (!(error instanceof Error)) {
    return String(error);
  }

  return error.cause instanceof Error && error.cause.message !== ''
    ? `${error.message}: ${error.cause.message}`
    : error.message;
}
