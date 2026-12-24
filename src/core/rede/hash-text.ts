/**
 * @file The hash of a standard, as rede computes it.
 */

import { createHash } from 'node:crypto';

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
