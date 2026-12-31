/**
 * @file Reads the names of the configurations that the person gave.
 */

import { UsageError } from '../errors/usage-error.ts';
import { CONFIG_NAMES, type ConfigName } from './configs.ts';

/**
 * Reads names, or numbers of the list, with spaces or commas between them.
 * @param text - What the person typed.
 * @param usage - The usage of the command, for its errors.
 * @returns The names, each one once.
 * @throws {UsageError} When a name is not a configuration.
 */
export function parseConfigs(text: string, usage: string): ConfigName[] {
  const words = text.split(/[\s,]+/).filter((word) => word !== '');
  const names = words.map((word) =>
    /^\d+$/.test(word) ? (CONFIG_NAMES[Number(word) - 1] ?? word) : word,
  );

  for (const name of names) {
    if (CONFIG_NAMES.every((known) => known !== name)) {
      throw new UsageError(
        `"${name}" is not a configuration. Use one or more of: ${CONFIG_NAMES.join(', ')}.`,
        usage,
      );
    }
  }

  return CONFIG_NAMES.filter((known) => names.includes(known));
}
