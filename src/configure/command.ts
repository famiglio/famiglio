/**
 * @file Parses arguments and executes the `famiglio configure` command with
 * interactive `@clack/prompts` selection or direct per-tool flags.
 */

import { parseArgs } from 'node:util';

import {
  cancel,
  confirm as clackConfirm,
  intro,
  isCancel,
  multiselect,
  note as clackNote,
  type Option,
  outro,
  select as clackSelect,
  spinner,
} from '@clack/prompts';

import { resolveRepoRoot } from '../adopt-standards.js';
import type { Theme } from '../theme.js';
import {
  createPackageInstaller,
  detectPackageManager,
} from './package-manager.js';
import {
  CONFIGURE_TOOLS,
  getConfigureTool,
  isConfigureToolId,
} from './registry.js';
import {
  CONFIGURE_TOOL_IDS,
  type ConfigureContext,
  type ConfigurePromptAdapter,
  type ConfigureToolChoice,
  type ConfigureToolId,
  type PackageInstaller,
  type SelectPromptChoice,
  type ToolConfigureOptions,
  type ToolConfigureResult,
} from './types.js';

/**
 * Validated options parsed from `famiglio configure` CLI arguments.
 */
export interface ConfigureArgs {
  /**
   * Optional target tool identifier (omitted to open the interactive tool picker).
   */
  readonly tool?: ConfigureToolId;
  /**
   * Overwrite existing configuration files without prompting.
   */
  readonly force: boolean;
  /**
   * Tool-specific flags forwarded to the selected tool runner.
   */
  readonly toolOptions: ToolConfigureOptions;
}

/**
 * Result of parsing `famiglio configure` CLI arguments.
 */
export type ParseConfigureResult =
  | {
      /**
       * Indicates parsing succeeded and help was requested.
       */
      readonly ok: true;
      /**
       * Indicates `-h` or `--help` was provided.
       */
      readonly help: true;
      /**
       * Optional specific tool whose help screen was requested.
       */
      readonly tool?: ConfigureToolId;
    }
  | {
      /**
       * Indicates parsing succeeded for executing tool configuration.
       */
      readonly ok: true;
      /**
       * Indicates help was not requested.
       */
      readonly help: false;
      /**
       * Validated command options.
       */
      readonly options: ConfigureArgs;
    }
  | {
      /**
       * Indicates argument validation failed.
       */
      readonly ok: false;
      /**
       * Clear error message describing the invalid tool or flag.
       */
      readonly message: string;
    };

/**
 * Dependencies injected into {@link runConfigureCommand}.
 */
export interface RunConfigureDeps {
  /**
   * Working directory used to resolve `{repoRoot}`.
   */
  readonly cwd?: string;
  /**
   * Standard output writer.
   */
  readonly stdout: (text: string) => void;
  /**
   * Standard error writer.
   */
  readonly stderr: (text: string) => void;
  /**
   * Purple witchy CLI theme instance.
   */
  readonly theme: Theme;
  /**
   * Optional interactive prompt adapter override (for testing).
   */
  readonly promptAdapter?: ConfigurePromptAdapter;
  /**
   * Optional package installer override (for testing).
   */
  readonly installer?: PackageInstaller;
  /**
   * Optional TTY indicator override (defaults to `Boolean(process.stdin.isTTY && process.stdout.isTTY)`).
   */
  readonly isInteractiveTty?: boolean;
}

/**
 * Checks whether an error was thrown by Node.js `parseArgs` validation.
 * @param error Caught error value.
 * @returns True when the error is a `TypeError` with an `ERR_PARSE_ARGS_` code.
 */
function isParseArgsError(error: unknown): error is TypeError {
  return (
    error instanceof TypeError &&
    'code' in error &&
    typeof error.code === 'string' &&
    error.code.startsWith('ERR_PARSE_ARGS_')
  );
}

/**
 * Parses and strictly validates arguments following `configure`.
 * @param args Raw arguments following `configure`.
 * @returns A {@link ParseConfigureResult}.
 */
export function parseConfigureArgs(
  args: readonly string[],
): ParseConfigureResult {
  let values: {
    readonly help?: boolean;
    readonly force?: boolean;
    readonly vscode?: boolean;
    readonly preset?: string;
  };
  let positionals: string[];

  try {
    const parsed = parseArgs({
      args: [...args],
      options: {
        help: { type: 'boolean', short: 'h' },
        force: { type: 'boolean' },
        vscode: { type: 'boolean' },
        preset: { type: 'string' },
      },
      strict: true,
      allowPositionals: true,
      allowNegative: true,
    });
    values = parsed.values;
    positionals = parsed.positionals;
  } catch (error: unknown) {
    // Convert expected node:util parseArgs validation errors into user-facing results.
    if (isParseArgsError(error)) {
      return { ok: false, message: error.message };
    }
    throw error;
  }

  if (positionals.length > 1) {
    return {
      ok: false,
      message: `Too many configure targets ("${positionals.join(' ')}"). Pass at most one tool: ${CONFIGURE_TOOL_IDS.join(', ')}.`,
    };
  }

  const rawTool = positionals[0];
  let resolvedTool: ConfigureToolId | undefined;

  if (rawTool !== undefined) {
    if (!isConfigureToolId(rawTool)) {
      return {
        ok: false,
        message: `Unknown configure tool "${rawTool}". Available tools: ${CONFIGURE_TOOL_IDS.join(', ')}.`,
      };
    }
    resolvedTool = rawTool;
  }

  if (values.help === true) {
    return resolvedTool === undefined
      ? { ok: true, help: true }
      : { ok: true, help: true, tool: resolvedTool };
  }

  if (resolvedTool !== 'editor' && values.vscode !== undefined) {
    const message =
      resolvedTool === undefined
        ? 'Option --vscode / --no-vscode requires the "editor" tool (for example, "famiglio configure editor --vscode").'
        : `Option --vscode / --no-vscode is only supported for "famiglio configure editor", not "${resolvedTool}".`;
    return { ok: false, message };
  }

  let validatedPreset: string | undefined;
  if (values.preset !== undefined) {
    const trimmedPreset = values.preset.trim();
    if (trimmedPreset === '') {
      return {
        ok: false,
        message: 'Option --preset requires a non-empty preset name.',
      };
    }
    if (resolvedTool === undefined) {
      return {
        ok: false,
        message:
          'Option --preset requires a specific tool name (for example, "famiglio configure <tool> --preset=<name>").',
      };
    }

    const toolDef = getConfigureTool(resolvedTool);
    const allowedPresets = toolDef.presets;
    if (allowedPresets === undefined || allowedPresets.length === 0) {
      return {
        ok: false,
        message: `Option --preset is not supported for "famiglio configure ${resolvedTool}".`,
      };
    }
    if (!allowedPresets.includes(trimmedPreset)) {
      return {
        ok: false,
        message: `Unknown preset "${trimmedPreset}" for "famiglio configure ${resolvedTool}". Available presets: ${allowedPresets.join(', ')}.`,
      };
    }
    validatedPreset = trimmedPreset;
  }

  const toolOptions: ToolConfigureOptions = {
    ...(values.vscode !== undefined && { vscode: values.vscode }),
    ...(validatedPreset !== undefined && { preset: validatedPreset }),
  };

  const options: ConfigureArgs =
    resolvedTool === undefined
      ? { force: values.force === true, toolOptions }
      : { tool: resolvedTool, force: values.force === true, toolOptions };

  return { ok: true, help: false, options };
}

/**
 * Creates the default `@clack/prompts` interactive prompt adapter.
 * @returns A {@link ConfigurePromptAdapter} backed by `@clack/prompts`.
 */
function createClackConfigurePromptAdapter(): ConfigurePromptAdapter {
  return {
    selectTools: async (
      tools: readonly ConfigureToolChoice[],
    ): Promise<readonly ConfigureToolId[] | undefined> => {
      const selected = await multiselect<ConfigureToolId>({
        message: 'Select tools to configure (space: toggle, enter: confirm)',
        options: tools.map((tool) => ({
          value: tool.id,
          label: tool.label,
          hint: tool.summary,
        })),
        required: true,
      });

      if (isCancel(selected)) {
        cancel('Configuration cancelled — no files were changed.');
        return undefined;
      }

      return selected;
    },
    confirm: async (
      message: string,
      shouldDefaultYes = false,
    ): Promise<boolean | undefined> => {
      const confirmed = await clackConfirm({
        message,
        initialValue: shouldDefaultYes,
      });

      if (isCancel(confirmed)) {
        cancel('Configuration cancelled.');
        return undefined;
      }

      return confirmed;
    },
    select: async <T extends string>(
      message: string,
      choices: readonly SelectPromptChoice<T>[],
      initialValue?: T,
    ): Promise<T | undefined> => {
      const options: Option<string>[] = choices.map((choice) => {
        const option: Option<string> = {
          value: choice.value,
          label: choice.label,
        };
        if (choice.hint !== undefined) {
          option.hint = choice.hint;
        }
        return option;
      });
      const selected = await clackSelect<string>({
        message,
        options,
        ...(initialValue !== undefined && { initialValue }),
      });

      if (isCancel(selected)) {
        cancel('Configuration cancelled.');
        return undefined;
      }

      return choices.find((choice) => choice.value === selected)?.value;
    },
  };
}

/**
 * Formats a concise witchy purple summary of all executed tools.
 * @param results Collected tool results.
 * @param theme Active CLI theme.
 * @returns Formatted multi-line summary ending with a newline.
 */
function formatConfigureSummary(
  results: readonly ToolConfigureResult[],
  theme: Theme,
): string {
  const writtenFiles = results.flatMap((result) => result.writtenFiles);
  const skippedFiles = results.flatMap((result) => result.skippedFiles);
  const installedPackages = results.flatMap(
    (result) => result.installedPackages,
  );
  const notes = results.flatMap((result) => result.notes);
  const toolNames = results.map((result) => result.tool).join(', ');

  const lines: string[] = [`✨ ${theme.heading(`Configured: ${toolNames}`)}`];

  if (installedPackages.length > 0) {
    lines.push(
      `📦 ${theme.muted('Installed devDependencies:')} ${theme.command(installedPackages.join(', '))}`,
    );
  }

  if (writtenFiles.length > 0) {
    lines.push(
      `📜 ${theme.muted('Written:')} ${theme.option(writtenFiles.join(', '))}`,
    );
  }

  if (skippedFiles.length > 0) {
    lines.push(
      `⏭️  ${theme.muted('Skipped existing:')} ${theme.option(skippedFiles.join(', '))} ${theme.muted('(pass --force to overwrite)')}`,
    );
  }

  if (notes.length > 0) {
    lines.push(`🪄 ${theme.heading('Next steps')}`);
    for (const entry of notes) {
      lines.push(`  • ${theme.accent(entry)}`);
    }
  }

  lines.push(`🌙 ${theme.muted('Configuration complete.')} 🐈‍⬛`, '');
  return lines.join('\n');
}

/**
 * Executes `famiglio configure` end-to-end and returns a process exit code.
 * @param options Validated CLI options.
 * @param deps IO, theme, prompt, and installer dependencies.
 * @returns `0` on success or user cancellation, or `1` on error.
 */
export async function runConfigureCommand(
  options: ConfigureArgs,
  deps: RunConfigureDeps,
): Promise<number> {
  const cwd = deps.cwd ?? process.cwd();
  const isInteractiveTty =
    deps.isInteractiveTty ??
    Boolean(process.stdin.isTTY && process.stdout.isTTY);
  const canPrompt = isInteractiveTty || deps.promptAdapter !== undefined;
  const useClackUi = isInteractiveTty && deps.promptAdapter === undefined;

  let activeSpinner: ReturnType<typeof spinner> | undefined;

  try {
    const repoRoot = resolveRepoRoot(cwd);
    const packageManager = detectPackageManager(repoRoot);
    const promptAdapter =
      deps.promptAdapter ?? createClackConfigurePromptAdapter();
    const installer = deps.installer ?? createPackageInstaller();

    if (useClackUi) {
      intro(deps.theme.heading('🔮 famiglio configure ✨'));
    }

    let selectedToolIds: readonly ConfigureToolId[];
    if (options.tool === undefined) {
      if (!canPrompt) {
        throw new Error(
          `Interactive tool selection requires a TTY. Pass a tool name: ${CONFIGURE_TOOL_IDS.join(', ')}.`,
        );
      }
      const picked = await promptAdapter.selectTools(CONFIGURE_TOOLS);
      if (picked === undefined || picked.length === 0) {
        if (!useClackUi) {
          deps.stdout(
            `${deps.theme.muted('🌙 Configuration cancelled — no files were changed.')}\n`,
          );
        }
        return 0;
      }
      selectedToolIds = picked;
    } else {
      selectedToolIds = [options.tool];
    }

    const ctx: ConfigureContext = {
      repoRoot,
      cwd,
      packageManager,
      force: options.force,
      canPrompt,
      useClackUi,
      theme: deps.theme,
      promptAdapter,
      installer,
      stdout: deps.stdout,
      stderr: deps.stderr,
      ...(useClackUi && {
        onStepStart: (message: string): void => {
          activeSpinner = spinner();
          activeSpinner.start(message);
        },
        onStepEnd: (message: string): void => {
          activeSpinner?.stop(message);
          activeSpinner = undefined;
        },
      }),
    };

    const results: ToolConfigureResult[] = [];
    let wasCancelled = false;

    for (const toolId of selectedToolIds) {
      const toolDef = getConfigureTool(toolId);
      const result = await toolDef.run(ctx, options.toolOptions);
      results.push(result);
      if (result.cancelled === true) {
        wasCancelled = true;
        break;
      }
    }

    if (wasCancelled) {
      if (!useClackUi) {
        deps.stdout(`${deps.theme.muted('🌙 Configuration cancelled.')}\n`);
      }
      return 0;
    }

    if (useClackUi) {
      const notes = results.flatMap((result) => result.notes);
      const writtenCount = results.reduce(
        (count, result) => count + result.writtenFiles.length,
        0,
      );
      const skippedCount = results.reduce(
        (count, result) => count + result.skippedFiles.length,
        0,
      );

      if (notes.length > 0) {
        clackNote(notes.join('\n'), 'Next steps');
      }

      const summaryParts = [`${String(writtenCount)} file(s) written`];
      if (skippedCount > 0) {
        summaryParts.push(`${String(skippedCount)} skipped`);
      }
      outro(deps.theme.accent(`✨ Done — ${summaryParts.join(', ')}`));
    } else {
      deps.stdout(formatConfigureSummary(results, deps.theme));
    }

    return 0;
  } catch (error: unknown) {
    activeSpinner?.stop('Step failed');
    activeSpinner = undefined;
    const message = error instanceof Error ? error.message : String(error);
    deps.stderr(
      `${deps.theme.error(`🔮 Error: ${message}`)}\n${deps.theme.muted('🌙 Run famiglio configure --help to see available options.')}\n`,
    );
    return 1;
  }
}
