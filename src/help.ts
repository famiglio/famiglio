/**
 * @file Composes the emoji-rich purple help output for the famiglio CLI and its subcommands.
 */

import { renderBanner } from './banner.js';
import { createTheme, type Theme } from './theme.js';

/**
 * Renders the complete witchy purple top-level help screen including banner, commands, usage, options, and examples.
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
    `  ${theme.command('famiglio')} ${theme.option('[command] [options]')}`,
    '',
    `🧙 ${theme.heading('Commands')}`,
    `  ${theme.command('adopt standards')}   ${theme.muted('Fetch and adopt Famiglio standards from famiglio/rede')}`,
    '',
    `🪄 ${theme.heading('Options')}`,
    `  ${theme.option('-h, --help')}        ${theme.muted('Show this spellbook of commands and options')}`,
    '',
    `✨ ${theme.heading('Examples')}`,
    `  ${theme.command('famiglio')}                        ${theme.muted('Summon the famiglio help spellbook')}`,
    `  ${theme.command('famiglio -h')}                     ${theme.muted('Same help output using the short flag')}`,
    `  ${theme.command('famiglio --help')}                 ${theme.muted('Same help output using the long flag')}`,
    `  ${theme.command('famiglio adopt standards')}        ${theme.muted('Interactively pick standards to adopt')}`,
    '',
    `🌙 ${theme.muted('Cast')} ${theme.accent('famiglio --help')} ${theme.muted('whenever you need guidance.')} 🐈‍⬛`,
  ];

  return sections.join('\n');
}

/**
 * Renders the witchy purple help screen for `famiglio adopt standards`.
 * @param theme Optional theme override for styling the help text.
 * @returns The formatted subcommand help screen without a trailing newline.
 */
export function renderAdoptStandardsHelp(theme: Theme = createTheme()): string {
  const sections: readonly string[] = [
    `🔮 ${theme.heading('famiglio adopt standards')} ✨`,
    `${theme.tagline('Download and adopt Famiglio standards from the latest famiglio/rede release tag.')}`,
    '',
    `📜 ${theme.heading('Usage')}`,
    `  ${theme.command('famiglio adopt standards')} ${theme.option('[options]')}`,
    '',
    `🪄 ${theme.heading('Options')}`,
    `  ${theme.option('--dir <path>')}            ${theme.muted('Target directory inside the repo (default: {repoRoot}/docs/standards)')}`,
    `  ${theme.option('--all')}                   ${theme.muted('Adopt all standards from the latest rede release')}`,
    `  ${theme.option('--category <list>')}       ${theme.muted('Comma-separated categories: workflow, repository, code, security-operations, project-types')}`,
    `  ${theme.option('--workflow')}              ${theme.muted('Adopt the Workflow category (combinable with other category shorthands)')}`,
    `  ${theme.option('--repository')}            ${theme.muted('Adopt the Repository category')}`,
    `  ${theme.option('--code')}                  ${theme.muted('Adopt the Code category')}`,
    `  ${theme.option('--security-operations')}   ${theme.muted('Adopt the Security and operations category')}`,
    `  ${theme.option('--project-types')}         ${theme.muted('Adopt the Project types category')}`,
    `  ${theme.option('-h, --help')}              ${theme.muted('Show help for adopt standards')}`,
    '',
    `✨ ${theme.heading('Examples')}`,
    `  ${theme.command('famiglio adopt standards')}                                ${theme.muted('Choose standards with interactive checkboxes')}`,
    `  ${theme.command('famiglio adopt standards --dir=./docs/standards --all')}   ${theme.muted('Adopt all standards into ./docs/standards')}`,
    `  ${theme.command('famiglio adopt standards --category=workflow,code')}       ${theme.muted('Adopt Workflow and Code standards')}`,
    `  ${theme.command('famiglio adopt standards --workflow --code')}              ${theme.muted('Same selection using shorthand flags')}`,
    '',
    `🌙 ${theme.muted('Selection modes (--all, --category, and category shorthands) are mutually exclusive.')} 🐈‍⬛`,
  ];

  return sections.join('\n');
}
