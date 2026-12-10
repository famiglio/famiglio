/**
 * @file Composes the emoji-rich purple help output for the famiglio CLI and its subcommands.
 */

import { renderBanner } from './banner.js';
import { CONFIGURE_TOOLS, getConfigureTool } from './configure/registry.js';
import type { ConfigureToolId } from './configure/types.js';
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
    `🐾 ${theme.tagline('Your terminal familiar for effortless DX. Summon configs, automate workflows, and cast away boilerplate in one command.')}`,
    '',
    `📜 ${theme.heading('Usage')}`,
    `  ${theme.command('famiglio')} ${theme.option('[command] [options]')}`,
    '',
    `🧙 ${theme.heading('Commands')}`,
    `  ${theme.command('adopt standards')}   ${theme.muted('Fetch and adopt Famiglio standards from famiglio/rede')}`,
    `  ${theme.command('configure')}         ${theme.muted('Interactively configure repository tooling (git, editor, renovate)')}`,
    '',
    `🪄 ${theme.heading('Options')}`,
    `  ${theme.option('-h, --help')}        ${theme.muted('Show this spellbook of commands and options')}`,
    '',
    `✨ ${theme.heading('Examples')}`,
    `  ${theme.command('famiglio')}                        ${theme.muted('Summon the famiglio help spellbook')}`,
    `  ${theme.command('famiglio -h')}                     ${theme.muted('Same help output using the short flag')}`,
    `  ${theme.command('famiglio --help')}                 ${theme.muted('Same help output using the long flag')}`,
    `  ${theme.command('famiglio adopt standards')}        ${theme.muted('Interactively pick standards to adopt')}`,
    `  ${theme.command('famiglio configure')}              ${theme.muted('Interactively pick repository tools to configure')}`,
    `  ${theme.command('famiglio configure editor --vscode')}  ${theme.muted('Configure .editorconfig and VS Code workspace files')}`,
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

/**
 * Renders the witchy purple overview help screen for `famiglio configure`.
 * @param theme Optional theme override for styling the help text.
 * @returns The formatted `configure` help screen without a trailing newline.
 */
export function renderConfigureHelp(theme: Theme = createTheme()): string {
  const toolLines = CONFIGURE_TOOLS.map(
    (tool) =>
      `  ${theme.command(tool.id.padEnd(12))}  ${theme.muted(tool.summary)}`,
  );

  const sections: readonly string[] = [
    `🔮 ${theme.heading('famiglio configure')} ✨`,
    `${theme.tagline('Configure Famiglio repository tooling interactively or one tool at a time.')}`,
    '',
    `📜 ${theme.heading('Usage')}`,
    `  ${theme.command('famiglio configure')} ${theme.option('[tool] [options]')}`,
    '',
    `🧰 ${theme.heading('Tools')}`,
    ...toolLines,
    '',
    `🪄 ${theme.heading('Options')}`,
    `  ${theme.option('--force')}         ${theme.muted('Overwrite existing configuration files without prompting')}`,
    `  ${theme.option('-h, --help')}      ${theme.muted('Show help for configure or a specific tool')}`,
    '',
    `✨ ${theme.heading('Examples')}`,
    `  ${theme.command('famiglio configure')}                     ${theme.muted('Choose tools interactively')}`,
    `  ${theme.command('famiglio configure git')}                 ${theme.muted('Write Famiglio .gitattributes')}`,
    `  ${theme.command('famiglio configure editor --vscode')}     ${theme.muted('Install editorconfig + VS Code configs')}`,
    `  ${theme.command('famiglio configure renovate')}            ${theme.muted('Write .github/renovate.json5 and show app links')}`,
    '',
    `🌙 ${theme.muted('Run')} ${theme.accent('famiglio configure <tool> --help')} ${theme.muted('for tool-specific options.')} 🐈‍⬛`,
  ];

  return sections.join('\n');
}

/**
 * Renders the witchy purple help screen for a single `famiglio configure <tool>`.
 * @param toolId Validated tool identifier.
 * @param theme Optional theme override for styling the help text.
 * @returns The formatted tool help screen without a trailing newline.
 */
export function renderConfigureToolHelp(
  toolId: ConfigureToolId,
  theme: Theme = createTheme(),
): string {
  const tool = getConfigureTool(toolId);
  const optionLines = tool.optionsHelp.map(
    (entry) =>
      `  ${theme.option(entry.flag.padEnd(18))}  ${theme.muted(entry.description)}`,
  );
  const exampleLines = tool.examples.map(
    (entry) =>
      `  ${theme.command(entry.command.padEnd(42))}  ${theme.muted(entry.description)}`,
  );

  const sections: readonly string[] = [
    `🔮 ${theme.heading(`famiglio configure ${tool.id}`)} ✨`,
    `${theme.tagline(tool.description)}`,
    '',
    `📜 ${theme.heading('Usage')}`,
    `  ${theme.command(tool.usage)}`,
    '',
    `🪄 ${theme.heading('Options')}`,
    ...optionLines,
    '',
    `✨ ${theme.heading('Examples')}`,
    ...exampleLines,
    '',
    `🌙 ${theme.muted('Run')} ${theme.accent('famiglio configure --help')} ${theme.muted('to see all available tools.')} 🐈‍⬛`,
  ];

  return sections.join('\n');
}
