/**
 * @file Renders the large purple figlet ASCII header for the famiglio CLI.
 */

import figlet, { type FontName } from 'figlet';

import { createTheme, type Theme } from './theme.js';

/**
 * Text rendered inside the large terminal banner.
 */
export const BANNER_TEXT = 'famiglio';

/**
 * Figlet font used for the terminal banner.
 */
export const BANNER_FONT: FontName = 'ANSI Shadow';

/**
 * Renders the multi-line famiglio ASCII art banner with a purple vertical gradient.
 * @param theme Optional theme override for styling the banner lines.
 * @returns The styled multi-line banner string.
 */
export function renderBanner(theme: Theme = createTheme()): string {
  const rawBanner = figlet.textSync(BANNER_TEXT, { font: BANNER_FONT });
  const lines = rawBanner.split(/\r?\n/);

  while (lines.length > 0 && (lines.at(-1)?.trim() ?? '') === '') {
    lines.pop();
  }

  return lines
    .map((line, index) => theme.bannerLine(line, index, lines.length))
    .join('\n');
}
