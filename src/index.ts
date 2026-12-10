/**
 * @file Public API exports for the famiglio CLI package.
 */

export { BANNER_FONT, BANNER_TEXT, renderBanner } from './banner.js';
export {
  type CliIo,
  MAX_ARG_COUNT,
  MAX_ARG_LENGTH,
  parseCliArgs,
  type ParseCliResult,
  type ParsedCommand,
  runCli,
  type RunCliOptions,
  runMain,
} from './cli.js';
export { renderHelp } from './help.js';
export { createTheme, PURPLE_PALETTE, type Theme } from './theme.js';
