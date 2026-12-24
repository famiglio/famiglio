/**
 * @file Reads the settings of Claude Code.
 */

import { isRecord } from '../json/is-record.ts';
import { CLAUDE_SETTINGS } from './claude-settings.ts';
import { wrongSettings } from './wrong-settings.ts';

/**
 * Reads the settings, which can be missing or empty.
 * @param text - The text of the file, if there is one.
 * @param file - The path of the file, for the error.
 * @returns What the file has, or an empty object without a file.
 * @throws {Problem} When they are not a JSON object.
 */
export function parseSettings(
  text: string | undefined,
  file = CLAUDE_SETTINGS,
): Record<string, unknown> {
  if (text === undefined || text.trim() === '') {
    return {};
  }

  let data: unknown;

  try {
    data = JSON.parse(text);
  } catch (error) {
    throw wrongSettings(
      error instanceof Error ? error.message : String(error),
      error,
      file,
    );
  }

  if (!isRecord(data)) {
    throw wrongSettings('It is not a JSON object.', undefined, file);
  }

  return data;
}
