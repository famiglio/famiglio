/**
 * @file Writes JSON with the spaces of the file that was there.
 */

/**
 * Writes the settings with the spaces and the line endings of the old text.
 * @param text - The old text, if there is one.
 * @param settings - The new settings.
 * @returns The new text.
 */
export function formatLike(
  text: string | undefined,
  settings: unknown,
): string {
  const indent = /^[{\s]*?\n([ \t]+)"/.exec(text ?? '')?.[1] ?? '  ';
  const json = `${JSON.stringify(settings, undefined, indent)}\n`;

  return text?.includes('\r\n') === true ? json.replaceAll('\n', '\r\n') : json;
}
