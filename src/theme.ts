/**
 * @file Defines the purple, witchy color palette and Chalk theme helpers for
 * the famiglio CLI. Reads NO_COLOR.
 */

// eslint-disable-next-line unicorn/import-style -- Chalk is a named constructor export required to create isolated color-level instances.
import chalk, { Chalk, type ColorSupportLevel } from 'chalk';

/**
 * Hex colors used across the witchy purple famiglio terminal theme.
 */
export const PURPLE_PALETTE: {
  readonly deepViolet: '#6d28d9';
  readonly royalPurple: '#7e22ce';
  readonly amethyst: '#9333ea';
  readonly spellbook: '#af5fff';
  readonly orchid: '#c084fc';
  readonly lavender: '#d8b4fe';
  readonly lilac: '#e9d5ff';
  readonly errorRose: '#f43f5e';
} = {
  deepViolet: '#6d28d9',
  royalPurple: '#7e22ce',
  amethyst: '#9333ea',
  spellbook: '#af5fff',
  orchid: '#c084fc',
  lavender: '#d8b4fe',
  lilac: '#e9d5ff',
  errorRose: '#f43f5e',
} as const;

const BANNER_GRADIENT: readonly string[] = [
  PURPLE_PALETTE.deepViolet,
  PURPLE_PALETTE.royalPurple,
  PURPLE_PALETTE.amethyst,
  PURPLE_PALETTE.spellbook,
  PURPLE_PALETTE.orchid,
  PURPLE_PALETTE.lavender,
];

/**
 * Styling functions for rendering famiglio CLI output.
 */
export interface Theme {
  /**
  Styles a single line of the ASCII banner using a vertical purple gradient.
  */
  bannerLine: (line: string, lineIndex: number, totalLines: number) => string;
  /**
  Styles section headings.
  */
  heading: (text: string) => string;
  /**
  Styles the CLI tagline.
  */
  tagline: (text: string) => string;
  /**
  Styles command names and invocations.
  */
  command: (text: string) => string;
  /**
  Styles CLI option flags.
  */
  option: (text: string) => string;
  /**
  Styles secondary or descriptive text.
  */
  muted: (text: string) => string;
  /**
  Styles highlighted accents.
  */
  accent: (text: string) => string;
  /**
  Styles error messages.
  */
  error: (text: string) => string;
}

/**
 * Creates a purple witchy terminal theme at the requested or detected color level,
 * honoring `NO_COLOR` when no explicit level override is supplied.
 * @param level Optional Chalk color support level override (`0`–`3`).
 * @returns A configured {@link Theme} instance.
 */
export function createTheme(level?: ColorSupportLevel): Theme {
  const noColor = process.env['NO_COLOR'];
  const resolvedLevel =
    level ?? (noColor === undefined || noColor === '' ? undefined : 0);
  const palette =
    resolvedLevel === undefined ? chalk : new Chalk({ level: resolvedLevel });

  return {
    bannerLine: (
      line: string,
      lineIndex: number,
      totalLines: number,
    ): string => {
      const maxIndex = Math.max(totalLines - 1, 1);
      const ratio = Math.min(Math.max(lineIndex / maxIndex, 0), 1);
      const stopIndex = Math.round(ratio * (BANNER_GRADIENT.length - 1));
      const color = BANNER_GRADIENT[stopIndex] ?? PURPLE_PALETTE.spellbook;
      return palette.bold.hex(color)(line);
    },
    heading: (text: string): string =>
      palette.bold.hex(PURPLE_PALETTE.spellbook)(text),
    tagline: (text: string): string =>
      palette.italic.hex(PURPLE_PALETTE.lavender)(text),
    command: (text: string): string =>
      palette.bold.hex(PURPLE_PALETTE.orchid)(text),
    option: (text: string): string =>
      palette.bold.hex(PURPLE_PALETTE.lilac)(text),
    muted: (text: string): string => palette.hex(PURPLE_PALETTE.lavender)(text),
    accent: (text: string): string =>
      palette.bold.hex(PURPLE_PALETTE.amethyst)(text),
    error: (text: string): string =>
      palette.bold.hex(PURPLE_PALETTE.errorRose)(text),
  };
}
