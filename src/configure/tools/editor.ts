/**
 * @file Tool runner for `famiglio configure editor` (installs `@famiglio/editorconfig`,
 * copies `.editorconfig`, and optionally installs `@famiglio/vscode-config` for `.vscode/`).
 */

import { readInstalledPackageFile, writeManagedFile } from '../fs-utils.js';
import {
  assertNodeModulesLayoutSupported,
  assertPackageJsonExists,
} from '../package-manager.js';
import type {
  ConfigureContext,
  ToolConfigureOptions,
  ToolConfigureResult,
  ToolDefinition,
} from '../types.js';

/**
 * Package providing the shared Famiglio `.editorconfig`.
 */
export const EDITORCONFIG_PACKAGE = '@famiglio/editorconfig';

/**
 * Package providing the shared Famiglio VS Code workspace configuration.
 */
export const VSCODE_CONFIG_PACKAGE = '@famiglio/vscode-config';

interface ManagedPackageCopy {
  readonly packageName: string;
  readonly sourcePath: string;
  readonly targetPath: string;
}

const EDITOR_BASE_FILES: readonly ManagedPackageCopy[] = [
  {
    packageName: EDITORCONFIG_PACKAGE,
    sourcePath: '.editorconfig',
    targetPath: '.editorconfig',
  },
];

const VSCODE_FILES: readonly ManagedPackageCopy[] = [
  {
    packageName: VSCODE_CONFIG_PACKAGE,
    sourcePath: 'extensions.json',
    targetPath: '.vscode/extensions.json',
  },
  {
    packageName: VSCODE_CONFIG_PACKAGE,
    sourcePath: 'settings.json',
    targetPath: '.vscode/settings.json',
  },
];

/**
 * Resolves whether VS Code workspace files should also be configured.
 * @param ctx Active configure execution context.
 * @param options Per-tool CLI flags.
 * @returns `true`, `false`, or `undefined` if the user cancelled the prompt.
 */
async function resolveIncludeVscode(
  ctx: ConfigureContext,
  options: ToolConfigureOptions,
): Promise<boolean | undefined> {
  if (options.vscode !== undefined) {
    return options.vscode;
  }

  if (!ctx.canPrompt) {
    return false;
  }

  return ctx.promptAdapter.confirm(
    `Also configure VS Code (.vscode/extensions.json, .vscode/settings.json) with ${VSCODE_CONFIG_PACKAGE}?`,
    false,
  );
}

/**
 * Installs editor config package(s) and copies their files into the repository.
 * @param ctx Active configure execution context.
 * @param options Per-tool CLI options (`--vscode` / `--no-vscode`).
 * @returns Summary of installed packages and written or skipped files.
 */
async function runEditorConfigure(
  ctx: ConfigureContext,
  options: ToolConfigureOptions,
): Promise<ToolConfigureResult> {
  const shouldIncludeVscode = await resolveIncludeVscode(ctx, options);
  if (shouldIncludeVscode === undefined) {
    return {
      tool: 'editor',
      writtenFiles: [],
      skippedFiles: [],
      installedPackages: [],
      notes: [],
      cancelled: true,
    };
  }

  assertPackageJsonExists(ctx.repoRoot);
  assertNodeModulesLayoutSupported(ctx.repoRoot, ctx.packageManager);

  const packagesToInstall = shouldIncludeVscode
    ? [EDITORCONFIG_PACKAGE, VSCODE_CONFIG_PACKAGE]
    : [EDITORCONFIG_PACKAGE];

  ctx.onStepStart?.(
    `Installing ${packagesToInstall.join(', ')} with ${ctx.packageManager}...`,
  );
  await ctx.installer.installDevDependencies(
    ctx.repoRoot,
    ctx.packageManager,
    packagesToInstall,
  );
  ctx.onStepEnd?.(`Installed ${packagesToInstall.join(', ')}`);

  const filesToCopy = shouldIncludeVscode
    ? [...EDITOR_BASE_FILES, ...VSCODE_FILES]
    : EDITOR_BASE_FILES;

  const writtenFiles: string[] = [];
  const skippedFiles: string[] = [];

  for (const entry of filesToCopy) {
    const content = readInstalledPackageFile(
      ctx.repoRoot,
      entry.packageName,
      entry.sourcePath,
    );
    const status = await writeManagedFile(ctx, entry.targetPath, content);
    if (status === 'cancelled') {
      return {
        tool: 'editor',
        writtenFiles,
        skippedFiles,
        installedPackages: packagesToInstall,
        notes: [],
        cancelled: true,
      };
    }
    if (status === 'written') {
      writtenFiles.push(entry.targetPath);
    } else {
      skippedFiles.push(entry.targetPath);
    }
  }

  return {
    tool: 'editor',
    writtenFiles,
    skippedFiles,
    installedPackages: packagesToInstall,
    notes: [],
  };
}

/**
 * Tool definition for `famiglio configure editor`.
 */
export const editorTool: ToolDefinition = {
  id: 'editor',
  label: 'Editor (.editorconfig, optional .vscode/)',
  summary:
    'Install @famiglio/editorconfig and copy .editorconfig (plus .vscode/ with --vscode)',
  description:
    'Install @famiglio/editorconfig and copy .editorconfig into the repository root. Pass --vscode (or accept the interactive prompt) to also install @famiglio/vscode-config and copy .vscode/extensions.json and .vscode/settings.json.',
  usage: 'famiglio configure editor [options]',
  optionsHelp: [
    {
      flag: '--vscode',
      description:
        'Also install @famiglio/vscode-config and copy .vscode/extensions.json and .vscode/settings.json',
    },
    {
      flag: '--no-vscode',
      description: 'Skip VS Code configuration without prompting',
    },
    {
      flag: '--force',
      description: 'Overwrite existing editor files without prompting',
    },
    {
      flag: '-h, --help',
      description: 'Show help for configure editor',
    },
  ],
  examples: [
    {
      command: 'famiglio configure editor',
      description: 'Configure .editorconfig and ask whether to add VS Code',
    },
    {
      command: 'famiglio configure editor --vscode',
      description: 'Configure both .editorconfig and .vscode/ settings',
    },
    {
      command: 'famiglio configure editor --no-vscode --force',
      description: 'Configure only .editorconfig non-interactively',
    },
  ],
  run: runEditorConfigure,
};
