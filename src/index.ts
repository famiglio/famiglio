/**
 * @file Public API exports for the famiglio CLI package.
 */

export {
  type AdoptPromptAdapter,
  type AdoptSelectionMode,
  type AdoptStandardsArgs,
  parseAdoptStandardsArgs,
  type ParseAdoptStandardsResult,
  runAdoptStandardsCommand,
  type RunAdoptStandardsDeps,
  type SelectStandardsPromptParams,
} from './adopt-command.js';
export {
  type AdoptedStandardMetadata,
  type AdoptStandardsSummary,
  applyAdoptedStandards,
  type ApplyAdoptedStandardsOptions,
  extractAdoptedMetadata,
  listInstalledStandardIds,
  replaceBetweenMarkers,
  resolveRepoRoot,
  resolveStandardsDir,
  rewriteStandardLinks,
} from './adopt-standards.js';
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
export { renderAdoptStandardsHelp, renderHelp } from './help.js';
export {
  CATEGORY_LABELS,
  DEFAULT_REDE_REPOSITORY,
  DEFAULT_TIMEOUT_MS,
  type FetchFn,
  fetchLatestRedeTag,
  fetchStandardFiles,
  fetchStandardsCatalog,
  MAX_FETCH_CONCURRENCY,
  MAX_RESPONSE_BYTES,
  parseStandardsIndex,
  type RedeFetchOptions,
  type RedeRelease,
  selectLatestReleaseTag,
  STANDARD_CATEGORIES,
  type StandardCatalogEntry,
  type StandardCategory,
} from './rede-client.js';
export { createTheme, PURPLE_PALETTE, type Theme } from './theme.js';
