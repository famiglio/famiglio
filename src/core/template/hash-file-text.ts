/**
 * @file The hash of a file, for the record of the template.
 */

import { createHash } from 'node:crypto';

/**
 * Computes the hash of a text for the record.
 * @param text - The text of a file.
 * @returns The SHA-256, in hexadecimal.
 */
export function hashFileText(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}
