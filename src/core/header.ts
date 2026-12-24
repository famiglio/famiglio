/**
 * @file The header of `famiglio` in a terminal: the rat of the logo, and the
 *   name at its right.
 */

/**
 * The lines of the header: the rat, in braille characters, and the name in the
 * Standard font of figlet. It is text, so that the CLI does not need figlet.
 */
const LINES: readonly (readonly [string, string])[] = [
  ['⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⣏⡦⠤⣤⠽⠤⡄', ''],
  ['⡴⠋⠙⢦⠀⠀⠀⠀⠀⣀⡤⠤⠣⢈⠇⠀⠁⣠⡿⡄', '   __                 _       _ _'],
  ['⠀⠀⣠⠏⠀⠀⡠⠂⠉⠀⠀⠀⠀⠀⢀⡀⠈⠀⠀⠈', '  / _| __ _ _ __ ___ (_) __ _| (_) ___'],
  ['⡴⠋⠀⠀⠀⡔⠀⠀⠀⠀⠀⡀⠀⡰⣯⡀⠀⠀⠀⠀', " | |_ / _` | '_ ` _ \\| |/ _` | | |/ _ \\"],
  ['⡇⠀⠀⠀⢰⠁⠀⠀⠀⠀⠀⡹⠂⢽⠎⠁⠀⠀⠀⠀', ' |  _| (_| | | | | | | | (_| | | | (_) |'],
  ['⢳⠀⠀⠀⠃⣴⠀⠀⢀⡠⠊⠀⠀⠀⠀⠀⠀⠀⠀⠀', String.raw` |_|  \__,_|_| |_| |_|_|\__, |_|_|\___/`],
  ['⠀⠙⢦⣤⣤⣬⡷⣣⠌⣁⠐⠋⠂⠀⠀⠀⠀⠀⠀⠀', '                        |___/'],
  ['⠀⠀⠀⠀⠀⠀⠀⠀⠉⠈⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀', ''],
];

/**
 * Writes the header.
 * @returns The header, without the blanks at the end of its lines.
 */
export function headerText(): string {
  return LINES.map(([rat, name]) =>
    // A blank braille character is not a space for JavaScript.
    `${rat}  ${name}`.replace(/[\s\u{2800}]+$/u, ''),
  ).join('\n');
}
