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
export {
  type ConfigureArgs,
  parseConfigureArgs,
  type ParseConfigureResult,
  runConfigureCommand,
  type RunConfigureDeps,
} from './configure/command.js';
export {
  isValidPackageName,
  readInstalledPackageFile,
  resolveRepoFile,
  writeManagedFile,
  type WriteManagedFileStatus,
} from './configure/fs-utils.js';
export {
  ensurePackageScripts,
  ensurePnpmWorkspaceAllowBuilds,
  ensurePnpmWorkspaceHoistPatterns,
  hasDeclaredDependency,
  readDeclaredDependencies,
  readInstalledPackagePeerDependency,
} from './configure/manifest-utils.js';
export {
  assertNodeModulesLayoutSupported,
  assertPackageJsonExists,
  buildDevInstallArgs,
  type BuildDevInstallArgsOptions,
  createPackageInstaller,
  detectPackageManager,
  isPnpmWorkspaceRoot,
  isValidPackageSpecifier,
  isYarnPnpRepository,
  type PackageManagerInvocation,
  type ResolveInvocationEnv,
  resolvePackageManagerInvocation,
} from './configure/package-manager.js';
export {
  CONFIGURE_TOOLS,
  getConfigureTool,
  isConfigureToolId,
} from './configure/registry.js';
export {
  GITATTRIBUTES_TEMPLATE,
  renderRenovateConfig,
  RENOVATE_APP_URL,
  RENOVATE_CONFIG_TEMPLATE,
  RENOVATE_DASHBOARD_URL,
} from './configure/templates.js';
export {
  EDITORCONFIG_PACKAGE,
  editorTool,
  VSCODE_CONFIG_PACKAGE,
} from './configure/tools/editor.js';
export { gitTool } from './configure/tools/git.js';
export {
  computeRenovateMinimumReleaseAgeDays,
  findCompetingRenovateConfigs,
  renovateTool,
} from './configure/tools/renovate.js';
export {
  CONFIGURE_TOOL_IDS,
  type ConfigureContext,
  type ConfigurePromptAdapter,
  type ConfigureToolChoice,
  type ConfigureToolExample,
  type ConfigureToolId,
  type ConfigureToolOptionHelp,
  PACKAGE_MANAGERS,
  type PackageInstaller,
  type PackageManager,
  type SelectPromptChoice,
  type ToolConfigureOptions,
  type ToolConfigureResult,
  type ToolDefinition,
} from './configure/types.js';
export {
  renderAdoptStandardsHelp,
  renderConfigureHelp,
  renderConfigureToolHelp,
  renderHelp,
} from './help.js';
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
