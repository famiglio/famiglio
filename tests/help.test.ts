/**
 * @file Tests the witchy purple top-level and subcommand help output composition.
 */

import { describe, expect, it } from 'vitest';

import { renderBanner } from '../src/banner.js';
import { renderAdoptStandardsHelp, renderHelp } from '../src/help.js';
import { createTheme } from '../src/theme.js';

describe('renderHelp', () => {
  it('includes the figlet banner, witchy emojis, commands, usage, options, and examples', () => {
    const theme = createTheme(0);
    const output = renderHelp(theme);

    expect(output).toContain(renderBanner(theme));
    expect(output).toContain('🔮');
    expect(output).toContain('✨');
    expect(output).toContain('📜 Usage');
    expect(output).toContain('famiglio [command] [options]');
    expect(output).toContain('🧙 Commands');
    expect(output).toContain('adopt standards');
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
