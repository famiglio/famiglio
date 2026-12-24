/**
 * @file Colors a text, when the stream shows colors.
 */

import { styleText } from 'node:util';

/**
 * A color or a style of `util.styleText`.
 */
export type Format = Parameters<typeof styleText>[0];

/**
 * Colors a text, or gives it back as it is.
 * @param hasColor - True when the stream shows colors.
 * @param format - The color or the style.
 * @param text - The text to color.
 * @returns The text, with or without the color.
 */
export function paint(hasColor: boolean, format: Format, text: string): string {
  return hasColor ? styleText(format, text, { validateStream: false }) : text;
}
