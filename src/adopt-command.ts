/**
 * @file Parses arguments and executes the `famiglio adopt standards` command
 * with interactive `@clack/prompts` checkboxes or non-interactive category/all flags.
 */

import path from 'node:path';
import { parseArgs } from 'node:util';

import {
  cancel,
  groupMultiselect,
  intro,
  isCancel,
  outro,
  spinner,
} from '@clack/prompts';

import {
  type AdoptStandardsSummary,
  applyAdoptedStandards,
  listInstalledStandardIds,
  resolveRepoRoot,
  resolveStandardsDir,
} from './adopt-standards.js';
import {
  CATEGORY_LABELS,
  fetchLatestRedeTag,
  fetchStandardFiles,
  fetchStandardsCatalog,
  type RedeFetchOptions,
  STANDARD_CATEGORIES,
  type StandardCatalogEntry,
  type StandardCategory,
} from './rede-client.js';
import type { Theme } from './theme.js';

/**
 * Validated selection mode for `famiglio adopt standards`.
 */
export type AdoptSelectionMode =
  | {
      /**
      Prompts the user interactively with grouped checkboxes.
      */
      readonly kind: 'interactive';
    }
  | {
      /**
      Adopts every standard in the latest rede release.
      */
      readonly kind: 'all';
    }
  | {
      /**
      Adopts every standard belonging to the requested categories.
      */
      readonly kind: 'categories';
      /**
      Non-empty, deduplicated list of requested category slugs.
      */
      readonly categories: readonly StandardCategory[];
    };

/**
 * Validated options parsed from `famiglio adopt standards` CLI arguments.
 */
export interface AdoptStandardsArgs {
  /**
  Optional `--dir` target directory (defaults to `{repoRoot}/docs/standards`).
  */
  readonly dir?: string;
  /**
  Selected standard filtering mode.
  */
  readonly selection: AdoptSelectionMode;
}

/**
 * Result of parsing `famiglio adopt standards` arguments.
 */
export type ParseAdoptStandardsResult =
  | {
      /**
      Indicates parsing succeeded and subcommand help was requested.
      */
      readonly ok: true;
      /**
      Indicates `-h` or `--help` was provided.
      */
      readonly help: true;
    }
  | {
      /**
      Indicates parsing succeeded for executing adoption.
      */
      readonly ok: true;
      /**
      Indicates help was not requested.
      */
      readonly help: false;
      /**
      Validated command options.
      */
      readonly options: AdoptStandardsArgs;
    }
  | {
      /**
      Indicates argument validation failed.
      */
      readonly ok: false;
      /**
      Clear error message describing the invalid option or conflict.
      */
      readonly message: string;
    };

/**
 * Parameters passed to {@link AdoptPromptAdapter.selectStandards}.
 */
export interface SelectStandardsPromptParams {
  /**
  Full catalog of standards available in the latest rede release.
  */
  readonly catalog: readonly StandardCatalogEntry[];
  /**
  Standard IDs already installed in the target directory.
  */
  readonly installedIds: readonly string[];
  /**
  Resolved rede release tag, such as `v0.10.0`.
  */
  readonly tag: string;
}

/**
 * Interactive prompt adapter for selecting standards (injectable for testing).
 */
export interface AdoptPromptAdapter {
  /**
  Prompts the user to choose standards; returns `undefined` when cancelled.
  */
  selectStandards: (
    params: SelectStandardsPromptParams,
  ) => Promise<readonly string[] | undefined>;
}

/**
 * Dependencies injected into {@link runAdoptStandardsCommand}.
 */
export interface RunAdoptStandardsDeps {
  /**
  Working directory used to resolve `{repoRoot}` and relative `--dir` paths.
  */
  readonly cwd?: string;
  /**
  Stdout writer.
  */
  readonly stdout: (text: string) => void;
  /**
  Stderr writer.
  */
  readonly stderr: (text: string) => void;
  /**
  Purple witchy CLI theme instance.
  */
  readonly theme: Theme;
  /**
  Optional GitHub fetch overrides (for testing or custom repository).
  */
  readonly redeFetch?: RedeFetchOptions;
  /**
  Optional interactive prompt adapter override (for testing).
  */
  readonly promptAdapter?: AdoptPromptAdapter;
  /**
  Optional TTY indicator override (defaults to `Boolean(process.stdin.isTTY && process.stdout.isTTY)`).
  */
  readonly isInteractiveTty?: boolean;
}

const VALID_CATEGORIES = new Set<string>(STANDARD_CATEGORIES);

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
 * Narrows a string to a validated {@link StandardCategory}.
 * @param value Candidate category slug.
 * @returns The typed {@link StandardCategory} or `undefined`.
 */
function toStandardCategory(value: string): StandardCategory | undefined {
  if (!VALID_CATEGORIES.has(value)) {
    return undefined;
  }
  for (const category of STANDARD_CATEGORIES) {
    if (category === value) {
      return category;
    }
  }
  return undefined;
}

/**
 * Parses comma-separated `--category` flag values into unique {@link StandardCategory} slugs.
 * @param rawValues Raw string values passed to `--category`.
 * @returns Validated category list or an error message.
 */
function parseCategoryOptionValues(
  rawValues: readonly string[],
):
  | { readonly ok: true; readonly categories: readonly StandardCategory[] }
  | { readonly ok: false; readonly message: string } {
  const categories: StandardCategory[] = [];
  const seen = new Set<StandardCategory>();

  for (const rawValue of rawValues) {
    if (rawValue.trim() === '') {
      return {
        ok: false,
        message: `Option --category requires a comma-separated list from: ${STANDARD_CATEGORIES.join(', ')}.`,
      };
    }

    for (const part of rawValue.split(',')) {
      const slug = part.trim().toLowerCase();
      if (slug === '') {
        return {
          ok: false,
          message: `Option --category contains an empty entry in "${rawValue}". Valid categories: ${STANDARD_CATEGORIES.join(', ')}.`,
        };
      }
      const category = toStandardCategory(slug);
      if (category === undefined) {
        return {
          ok: false,
          message: `Unknown category "${part.trim()}". Valid categories: ${STANDARD_CATEGORIES.join(', ')}.`,
        };
      }
      if (seen.has(category)) {
        continue;
      }

      seen.add(category);
      categories.push(category);
    }
  }

  return { ok: true, categories };
}

/**
 * Parses and strictly validates arguments for `famiglio adopt standards`.
 * @param args Raw arguments following `adopt standards`.
 * @returns A {@link ParseAdoptStandardsResult}.
 */
export function parseAdoptStandardsArgs(
  args: readonly string[],
): ParseAdoptStandardsResult {
  let values: {
    readonly help?: boolean;
    readonly dir?: string;
    readonly all?: boolean;
    readonly category?: string[];
    readonly workflow?: boolean;
    readonly repository?: boolean;
    readonly code?: boolean;
    readonly 'security-operations'?: boolean;
    readonly 'project-types'?: boolean;
  };

  try {
    const parsed = parseArgs({
      args: [...args],
      options: {
        help: { type: 'boolean', short: 'h' },
        dir: { type: 'string' },
        all: { type: 'boolean' },
        category: { type: 'string', multiple: true },
        workflow: { type: 'boolean' },
        repository: { type: 'boolean' },
        code: { type: 'boolean' },
        'security-operations': { type: 'boolean' },
        'project-types': { type: 'boolean' },
      },
      strict: true,
      allowPositionals: false,
    });
    values = parsed.values;
  } catch (error: unknown) {
    // Convert expected node:util parseArgs validation errors into user-facing results.
    if (isParseArgsError(error)) {
      return { ok: false, message: error.message };
    }
    throw error;
  }

  if (values.help === true) {
    return { ok: true, help: true };
  }

  if (values.dir !== undefined && values.dir.trim() === '') {
    return { ok: false, message: 'Option --dir must be a non-empty path.' };
  }

  const hasAll = values.all === true;
  const hasCategoryFlag =
    values.category !== undefined && values.category.length > 0;
  const shorthandCategories: StandardCategory[] = [];
  if (values.workflow === true) shorthandCategories.push('workflow');
  if (values.repository === true) shorthandCategories.push('repository');
  if (values.code === true) shorthandCategories.push('code');
  if (values['security-operations'] === true) {
    shorthandCategories.push('security-operations');
  }
  if (values['project-types'] === true)
    shorthandCategories.push('project-types');
  const hasShorthand = shorthandCategories.length > 0;

  const activeModes = [hasAll, hasCategoryFlag, hasShorthand].filter(Boolean);
  if (activeModes.length > 1) {
    return {
      ok: false,
      message:
        'Flags --all, --category, and category shorthands (--workflow, --repository, --code, --security-operations, --project-types) are mutually exclusive.',
    };
  }

  let selection: AdoptSelectionMode;
  if (hasAll) {
    selection = { kind: 'all' };
  } else if (hasCategoryFlag && values.category !== undefined) {
    const parsedCategories = parseCategoryOptionValues(values.category);
    if (!parsedCategories.ok) {
      return parsedCategories;
    }
    selection = { kind: 'categories', categories: parsedCategories.categories };
  } else if (hasShorthand) {
    selection = { kind: 'categories', categories: shorthandCategories };
  } else {
    selection = { kind: 'interactive' };
  }

  const options: AdoptStandardsArgs =
    values.dir === undefined
      ? { selection }
      : { dir: values.dir.trim(), selection };

  return { ok: true, help: false, options };
}

/**
 * Creates the default `@clack/prompts` interactive checkbox adapter.
 * @param theme Active purple CLI theme.
 * @returns An {@link AdoptPromptAdapter} backed by `@clack/prompts`.
 */
function createClackPromptAdapter(theme: Theme): AdoptPromptAdapter {
  return {
    selectStandards: async (
      params: SelectStandardsPromptParams,
    ): Promise<readonly string[] | undefined> => {
      const groupedOptions: Record<
        string,
        Array<{ value: string; label: string; hint: string }>
      > = {};

      for (const category of STANDARD_CATEGORIES) {
        const items = params.catalog.filter(
          (entry) => entry.category === category,
        );
        if (items.length === 0) {
          continue;
        }
        groupedOptions[theme.heading(CATEGORY_LABELS[category])] = items.map(
          (entry) => ({
            value: entry.id,
            label: `${entry.title} (${entry.prefix})`,
            hint: entry.summary,
          }),
        );
      }

      const catalogIds = new Set(params.catalog.map((entry) => entry.id));
      const initialValues = params.installedIds.filter((id) =>
        catalogIds.has(id),
      );

      const promptResult = await groupMultiselect<string>({
        message: `Select standards from rede ${params.tag} (space: toggle item/group, enter: confirm)`,
        options: groupedOptions,
        initialValues,
        required: true,
      });

      if (isCancel(promptResult)) {
        cancel('Adoption cancelled — no files were changed.');
        return undefined;
      }

      return promptResult;
    },
  };
}

/**
 * Selects standard IDs from the catalog based on the validated CLI selection mode.
 * @param catalog Parsed standards catalog.
 * @param selection Validated selection mode.
 * @param installedIds Standard IDs already present in the target directory.
 * @param tag Resolved rede release tag.
 * @param deps Command dependencies.
 * @returns Selected standard IDs, or `undefined` if interactive selection was cancelled.
 */
async function resolveSelectedStandardIds(
  catalog: readonly StandardCatalogEntry[],
  selection: AdoptSelectionMode,
  installedIds: readonly string[],
  tag: string,
  deps: RunAdoptStandardsDeps,
): Promise<readonly string[] | undefined> {
  if (selection.kind === 'all') {
    return catalog.map((entry) => entry.id);
  }

  if (selection.kind === 'categories') {
    const requested = new Set(selection.categories);
    const matching = catalog
      .filter((entry) => requested.has(entry.category))
      .map((entry) => entry.id);
    if (matching.length === 0) {
      throw new Error(
        `No standards found for categories: ${selection.categories.join(', ')}.`,
      );
    }
    return matching;
  }

  const isTty =
    deps.isInteractiveTty ??
    Boolean(process.stdin.isTTY && process.stdout.isTTY);
  if (!isTty && deps.promptAdapter === undefined) {
    throw new Error(
      'Interactive checkbox selection requires a TTY. Pass --all, --category=<list>, or a category flag (such as --workflow).',
    );
  }

  const adapter = deps.promptAdapter ?? createClackPromptAdapter(deps.theme);
  return adapter.selectStandards({ catalog, installedIds, tag });
}

/**
 * Formats a concise purple summary of adopted files.
 * @param summary Written files and adopted metadata.
 * @param repoRoot Repository root directory.
 * @param downloadedCount Number of standards downloaded in this run.
 * @param theme Active CLI theme.
 * @returns Formatted summary lines ending with a newline.
 */
function formatAdoptionSummary(
  summary: AdoptStandardsSummary,
  repoRoot: string,
  downloadedCount: number,
  theme: Theme,
): string {
  const relDir = path
    .relative(repoRoot, summary.standardsDir)
    .split(path.sep)
    .join(path.posix.sep);
  const displayDir = relDir === '' ? '.' : relDir;
  return [
    `✨ ${theme.heading(`Adopted ${String(downloadedCount)} standard(s) from rede ${summary.tag}`)}`,
    `📜 ${theme.muted('Directory:')} ${theme.command(displayDir)}`,
    `🪄 ${theme.muted('Updated:')} ${theme.option(`${displayDir}/README.md`)} ${theme.muted('and')} ${theme.option('AGENTS.md')}`,
    `🌙 ${theme.muted(`Total adopted standards in repository: ${String(summary.adoptedIds.length)}`)} 🐈‍⬛`,
    '',
  ].join('\n');
}

/**
 * Executes `famiglio adopt standards` end-to-end and returns a process exit code.
 * @param options Validated CLI options.
 * @param deps IO, theme, GitHub fetch, and prompt dependencies.
 * @returns `0` on success or user cancellation, or `1` on error.
 */
export async function runAdoptStandardsCommand(
  options: AdoptStandardsArgs,
  deps: RunAdoptStandardsDeps,
): Promise<number> {
  const cwd = deps.cwd ?? process.cwd();
  const isInteractiveTty =
    deps.isInteractiveTty ??
    Boolean(process.stdin.isTTY && process.stdout.isTTY);
  const useClackUi = isInteractiveTty && deps.promptAdapter === undefined;

  try {
    const repoRoot = resolveRepoRoot(cwd);
    const standardsDir = resolveStandardsDir(repoRoot, options.dir, cwd);

    if (useClackUi) {
      intro(deps.theme.heading('🔮 famiglio adopt standards ✨'));
    }

    const fetchSpinner = useClackUi ? spinner() : undefined;
    fetchSpinner?.start('Checking latest famiglio/rede release tag...');

    const release = await fetchLatestRedeTag(deps.redeFetch);
    fetchSpinner?.message(
      `Loading standards catalog for rede ${release.tag}...`,
    );
    const catalog = await fetchStandardsCatalog(release.tag, deps.redeFetch);
    fetchSpinner?.stop(
      `Found rede ${release.tag} (${String(catalog.length)} standards)`,
    );

    const installedIds = listInstalledStandardIds(standardsDir);
    const selectedIds = await resolveSelectedStandardIds(
      catalog,
      options.selection,
      installedIds,
      release.tag,
      deps,
    );

    if (selectedIds === undefined || selectedIds.length === 0) {
      if (!useClackUi) {
        deps.stdout(
          `${deps.theme.muted('🌙 Adoption cancelled — no files were changed.')}\n`,
        );
      }
      return 0;
    }

    const downloadSpinner = useClackUi ? spinner() : undefined;
    downloadSpinner?.start(
      `Downloading ${String(selectedIds.length)} standard(s) from rede ${release.tag}...`,
    );
    const downloadedFiles = await fetchStandardFiles(
      release.tag,
      selectedIds,
      deps.redeFetch,
    );
    const summary = applyAdoptedStandards({
      repoRoot,
      standardsDir,
      version: release.version,
      downloadedFiles,
      ...(deps.redeFetch?.repository !== undefined && {
        repository: deps.redeFetch.repository,
      }),
    });
    downloadSpinner?.stop(
      `Downloaded ${String(downloadedFiles.size)} standard(s) (${release.tag})`,
    );

    if (useClackUi) {
      outro(
        deps.theme.accent(
          `✨ Updated ${path.relative(repoRoot, summary.standardsDir)}/README.md and AGENTS.md`,
        ),
      );
    } else {
      deps.stdout(
        formatAdoptionSummary(
          summary,
          repoRoot,
          downloadedFiles.size,
          deps.theme,
        ),
      );
    }

    return 0;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    deps.stderr(
      `${deps.theme.error(`🔮 Error: ${message}`)}\n${deps.theme.muted('🌙 Run famiglio adopt standards --help to see available options.')}\n`,
    );
    return 1;
  }
}
