/**
 * @file Reads one part of the settings of Claude Code.
 */

import { isRecord } from '../json/is-record.ts';
import { wrongSettings } from './wrong-settings.ts';

/**
 * Reads a part of the settings that must be an object.
 * @param settings - All that the file has.
 * @param key - The name of the part.
 * @returns The part, or an empty object when it is missing.
 * @throws {Problem} When it is something else.
 */
export function settingsSection(
  settings: Record<string, unknown>,
  key: string,
): Record<string, unknown> {
  const value = settings[key] ?? {};

  if (!isRecord(value)) {
    throw wrongSettings(`"${key}" is not an object.`);
  }

  return value;
}
