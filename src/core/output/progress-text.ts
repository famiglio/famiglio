/**
 * @file The text next to the spinner.
 */

import { stripVTControlCharacters } from 'node:util';

/**
 * The columns that the text cannot use: the star, the space after it, and the
 * last column, where some terminals already go to the next line.
 */
const TAKEN = 3;

/**
 * Writes the step, the time that has passed, and the last line of the program,
 * all on one line of the terminal.
 * @param step - What famiglio is doing.
 * @param milliseconds - How long it has taken until now.
 * @param line - The last line that the program printed, or an empty text.
 * @param columns - The width of the terminal.
 * @returns The text, without control characters.
 */
export function progressText(
  step: string,
  milliseconds: number,
  line: string,
  columns: number,
): string {
  // Show the time as 5s, or as 1m 05s.
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const time =
    minutes === 0
      ? `${seconds}s`
      : `${minutes}m ${String(seconds % 60).padStart(2, '0')}s`;

  // The line comes from another program, so it must not control the terminal.
  const clean = stripVTControlCharacters(line)
    .replaceAll(/[\p{Cc}\p{Cf}]/gu, ' ')
    .trim();
  const text = [`${step} (${time})`, clean]
    .filter((part) => part !== '')
    .join(' · ');

  // Cut between characters, and not in the middle of one.
  const characters = [...text];
  const room = Math.max(1, columns - TAKEN);

  return characters.length <= room
    ? text
    : `${characters.slice(0, room - 1).join('')}…`;
}
