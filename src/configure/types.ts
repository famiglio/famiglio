/**
 * @file Shared types and interfaces for the `famiglio configure` command family.
 */

import type { Theme } from '../theme.js';

/**
 * Ordered list of tool identifiers supported by `famiglio configure`.
 */
export const CONFIGURE_TOOL_IDS = ['git', 'editor', 'renovate'] as const;

/**
 * Validated tool identifier accepted by `famiglio configure`.
 */
export type ConfigureToolId = (typeof CONFIGURE_TOOL_IDS)[number];

/**
 * Package managers supported for installing devDependencies.
 */
export const PACKAGE_MANAGERS = ['pnpm', 'npm', 'yarn', 'bun'] as const;

/**
 * Detected or configured package manager name.
 */
export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

/**
 * Single CLI option entry rendered in tool-specific help screens.
 */
export interface ConfigureToolOptionHelp {
  /**
   * Flag signature shown to the user, such as `--vscode`.
   */
  readonly flag: string;
  /**
   * Short description of what the option controls.
   */
  readonly description: string;
}

/**
 * Single example entry rendered in tool-specific help screens.
 */
export interface ConfigureToolExample {
  /**
   * Example command invocation.
   */
  readonly command: string;
  /**
   * Explanation of what the example does.
   */
  readonly description: string;
}

/**
 * Summary metadata displayed when choosing tools interactively.
 */
export interface ConfigureToolChoice {
  /**
   * Stable tool identifier.
   */
  readonly id: ConfigureToolId;
  /**
   * Human-readable display label.
   */
  readonly label: string;
  /**
   * Short one-line description of what the tool configures.
   */
  readonly summary: string;
}

/**
 * Single choice rendered in an interactive single-select prompt.
 */
export interface SelectPromptChoice<T extends string = string> {
  /**
   * Value returned when the choice is selected.
   */
  readonly value: T;
  /**
   * Human-readable display label.
   */
  readonly label: string;
  /**
   * Optional secondary hint displayed next to the label.
   */
  readonly hint?: string;
}

/**
 * Interactive prompt adapter for `famiglio configure` (injectable for tests).
 */
export interface ConfigurePromptAdapter {
  /**
   * Prompts the user to select one or more tools; returns `undefined` on cancellation.
   */
  selectTools: (
    tools: readonly ConfigureToolChoice[],
  ) => Promise<readonly ConfigureToolId[] | undefined>;
  /**
   * Prompts the user for a yes/no confirmation; returns `undefined` on cancellation.
   */
  confirm: (
    message: string,
    shouldDefaultYes?: boolean,
  ) => Promise<boolean | undefined>;
  /**
   * Prompts the user to pick a single choice; returns `undefined` on cancellation.
   */
  select: <T extends string>(
    message: string,
    choices: readonly SelectPromptChoice<T>[],
    initialValue?: T,
  ) => Promise<T | undefined>;
}

/**
 * Package installer abstraction used by tool runners (injectable for tests).
 */
export interface PackageInstaller {
  /**
   * Installs one or more packages as devDependencies in `repoRoot`.
   */
  installDevDependencies: (
    repoRoot: string,
    packageManager: PackageManager,
    packages: readonly string[],
  ) => Promise<void>;
}

/**
 * Per-tool CLI flags forwarded to a tool runner.
 */
export interface ToolConfigureOptions {
  /**
   * Explicit VS Code toggle for `editor` (`--vscode` / `--no-vscode`).
   */
  readonly vscode?: boolean;
  /**
   * Validated preset name passed via `--preset <name>` for tools that declare presets.
   */
  readonly preset?: string;
}

/**
 * Outcome of running a single tool configurator.
 */
export interface ToolConfigureResult {
  /**
   * Identifier of the tool that ran.
   */
  readonly tool: ConfigureToolId;
  /**
   * Repository-relative POSIX paths created or overwritten.
   */
  readonly writtenFiles: readonly string[];
  /**
   * Repository-relative POSIX paths left untouched because they already existed.
   */
  readonly skippedFiles: readonly string[];
  /**
   * Package names installed as devDependencies during this run.
   */
  readonly installedPackages: readonly string[];
  /**
   * Additional next-step guidance to display after configuration.
   */
  readonly notes: readonly string[];
  /**
   * True when the user cancelled an interactive prompt mid-tool.
   */
  readonly cancelled?: boolean;
}

/**
 * Execution context passed to each tool configurator.
 */
export interface ConfigureContext {
  /**
   * Resolved repository root directory.
   */
  readonly repoRoot: string;
  /**
   * Working directory from which the CLI was invoked.
   */
  readonly cwd: string;
  /**
   * Package manager detected for the repository.
   */
  readonly packageManager: PackageManager;
  /**
   * Whether existing files should be overwritten without asking.
   */
  readonly force: boolean;
  /**
   * Whether interactive prompting is available (TTY or injected adapter).
   */
  readonly canPrompt: boolean;
  /**
   * Whether Clack terminal UI chrome (intro, spinners, outro) is enabled.
   */
  readonly useClackUi: boolean;
  /**
   * Active purple witchy CLI theme.
   */
  readonly theme: Theme;
  /**
   * Interactive prompt adapter.
   */
  readonly promptAdapter: ConfigurePromptAdapter;
  /**
   * Package manager installer implementation.
   */
  readonly installer: PackageInstaller;
  /**
   * Standard output writer.
   */
  readonly stdout: (text: string) => void;
  /**
   * Standard error writer.
   */
  readonly stderr: (text: string) => void;
  /**
   * Optional hook invoked when a long-running step begins.
   */
  readonly onStepStart?: (message: string) => void;
  /**
   * Optional hook invoked when a long-running step completes.
   */
  readonly onStepEnd?: (message: string) => void;
}

/**
 * Complete definition of a `famiglio configure` tool.
 */
export interface ToolDefinition extends ConfigureToolChoice {
  /**
   * Longer description shown in tool-specific help output.
   */
  readonly description: string;
  /**
   * Usage line shown in tool-specific help output.
   */
  readonly usage: string;
  /**
   * Tool-specific and common options documented in help output.
   */
  readonly optionsHelp: readonly ConfigureToolOptionHelp[];
  /**
   * Example invocations shown in help output.
   */
  readonly examples: readonly ConfigureToolExample[];
  /**
   * Optional list of preset names accepted via `--preset <name>`.
   */
  readonly presets?: readonly string[];
  /**
   * Executes the tool configuration workflow.
   */
  readonly run: (
    ctx: ConfigureContext,
    options: ToolConfigureOptions,
  ) => Promise<ToolConfigureResult>;
}
