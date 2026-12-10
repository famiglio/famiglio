/**
 * @file Tests the witchy purple top-level and subcommand help output composition.
 */

import { describe, expect, it } from 'vitest';

import { renderBanner } from '../src/banner.js';
import {
  renderAdoptStandardsHelp,
  renderConfigureHelp,
  renderConfigureToolHelp,
  renderHelp,
} from '../src/help.js';
import { createTheme } from '../src/theme.js';

describe('renderHelp', () => {
  it('includes the figlet banner, witchy emojis, commands, usage, options, and examples', () => {
    const theme = createTheme(0);
    const output = renderHelp(theme);

    expect(output).toContain(renderBanner(theme));
    expect(output).toContain('🐾');
    expect(output).toContain(
      'Your terminal familiar for effortless DX. Summon configs, automate workflows, and cast away boilerplate in one command.',
    );
    expect(output).toContain('✨');
    expect(output).toContain('📜 Usage');
    expect(output).toContain('famiglio [command] [options]');
    expect(output).toContain('🧙 Commands');
    expect(output).toContain('adopt standards');
    expect(output).toContain('configure');
    expect(output).toContain('🪄 Options');
    expect(output).toContain('-h, --help');
    expect(output).toContain('✨ Examples');
    expect(output).toContain('famiglio -h');
    expect(output).toContain('famiglio --help');
    expect(output).toContain('🌙');
  });

  it('includes ANSI purple styling when rendered with truecolor theme', () => {
    const output = renderHelp(createTheme(3));

    expect(output).toContain('\u{1B}[38;2;');
  });
});

describe('renderAdoptStandardsHelp', () => {
  it('documents --dir, --all, --category, and all category shorthand flags', () => {
    const output = renderAdoptStandardsHelp(createTheme(0));

    expect(output).toContain('famiglio adopt standards');
    expect(output).toContain('--dir <path>');
    expect(output).toContain('--all');
    expect(output).toContain('--category <list>');
    expect(output).toContain('--workflow');
    expect(output).toContain('--repository');
    expect(output).toContain('--code');
    expect(output).toContain('--security-operations');
    expect(output).toContain('--project-types');
  });
});

describe('renderConfigureHelp and renderConfigureToolHelp', () => {
  it('lists all configure tools and common options in overview help', () => {
    const output = renderConfigureHelp(createTheme(0));

    expect(output).toContain('famiglio configure');
    expect(output).toContain('git');
    expect(output).toContain('editor');
    expect(output).toContain('renovate');
    expect(output).toContain('--force');
  });

  it('renders tool-specific help for editor including --vscode', () => {
    const output = renderConfigureToolHelp('editor', createTheme(0));

    expect(output).toContain('famiglio configure editor');
    expect(output).toContain('--vscode');
    expect(output).toContain('--no-vscode');
  });
});
