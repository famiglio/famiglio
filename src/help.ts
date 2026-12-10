/**
 * @file Composes the emoji-rich purple help output for the famiglio CLI.
 */

import { renderBanner } from './banner.js';
import { createTheme, type Theme } from './theme.js';

/**
 * Renders the complete witchy purple help screen including banner, usage, options, and examples.
 * @param theme Optional theme override for styling the help text.
 * @returns The formatted help screen without a trailing newline.
 */
export function renderHelp(theme: Theme = createTheme()): string {
  const banner = renderBanner(theme);

  const sections: readonly string[] = [
    banner,
    '',
    `🔮 ${theme.tagline('Your purple command-line familiar')} ✨`,
    '',
    `📜 ${theme.heading('Usage')}`,
    `  ${theme.command('famiglio')} ${theme.option('[options]')}`,
    '',
    `🪄 ${theme.heading('Options')}`,
    `  ${theme.option('-h, --help')}   ${theme.muted('Show this spellbook of commands and options')}`,
    '',
    `✨ ${theme.heading('Examples')}`,
    `  ${theme.command('famiglio')}          ${theme.muted('Summon the famiglio help spellbook')}`,
    `  ${theme.command('famiglio -h')}       ${theme.muted('Same help output using the short flag')}`,
    `  ${theme.command('famiglio --help')}   ${theme.muted('Same help output using the long flag')}`,
    '',
    `🌙 ${theme.muted('Cast')} ${theme.accent('famiglio --help')} ${theme.muted('whenever you need guidance.')} 🐈‍⬛`,
  ];

  return sections.join('\n');
}
