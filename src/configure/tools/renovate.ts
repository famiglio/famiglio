/**
 * @file Tool runner for `famiglio configure renovate` (writes `.github/renovate.json5`, DP-7 & DP-9).
 */

import fs from 'node:fs';
import path from 'node:path';

import { writeManagedFile } from '../fs-utils.js';
import {
  renderRenovateConfig,
  RENOVATE_APP_URL,
  RENOVATE_DASHBOARD_URL,
} from '../templates.js';
import type {
  ConfigureContext,
  ToolConfigureResult,
  ToolDefinition,
} from '../types.js';

const RENOVATE_CONFIG_PATH = '.github/renovate.json5';
const MINUTES_PER_DAY = 1440;
const DEFAULT_RENOVATE_DELAY_DAYS = 3;
const DELAY_BUFFER_DAYS = 2;

const COMPETING_RENOVATE_FILES: readonly string[] = [
  'renovate.json',
  'renovate.json5',
  '.github/renovate.json',
  '.gitlab/renovate.json',
  '.gitlab/renovate.json5',
  '.renovaterc',
  '.renovaterc.json',
  '.renovaterc.json5',
];

/**
 * Finds existing Renovate configurations outside `.github/renovate.json5` that would
 * shadow or duplicate the Famiglio configuration (DP-9).
 * @param repoRoot Repository root directory.
 * @returns List of competing configuration locations (relative paths or `package.json ("renovate")`).
 */
export function findCompetingRenovateConfigs(
  repoRoot: string,
): readonly string[] {
  const resolvedRoot = path.resolve(repoRoot);
  const found: string[] = [];

  for (const relativePath of COMPETING_RENOVATE_FILES) {
    if (fs.existsSync(path.join(resolvedRoot, relativePath))) {
      found.push(relativePath);
    }
  }

  const manifestPath = path.join(resolvedRoot, 'package.json');
  if (fs.existsSync(manifestPath)) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    } catch (error: unknown) {
      // Ignore malformed JSON so competing-file checks remain non-fatal on unrelated syntax errors.
      if (error instanceof SyntaxError) {
        return found;
      }
      throw error;
    }

    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      !Array.isArray(parsed) &&
      Object.hasOwn(parsed, 'renovate')
    ) {
      found.push('package.json ("renovate")');
    }
  }

  return found;
}

/**
 * Reads a numeric `minimumReleaseAge` (in minutes) from `{repoRoot}/pnpm-workspace.yaml` if present.
 * @param repoRoot Repository root directory.
 * @returns Positive integer minutes or `undefined` when not configured.
 */
function readPnpmMinimumReleaseAgeMinutes(
  repoRoot: string,
): number | undefined {
  const workspacePath = path.resolve(repoRoot, 'pnpm-workspace.yaml');
  if (!fs.existsSync(workspacePath)) {
    return undefined;
  }

  const lines = fs.readFileSync(workspacePath, 'utf8').split(/\r?\n/u);
  for (const line of lines) {
    const isIndented = line.startsWith(' ') || line.startsWith('\t');
    if (isIndented) {
      continue;
    }
    const trimmed = line.trim();
    if (!trimmed.startsWith('minimumReleaseAge:')) {
      continue;
    }

    const rawValue = trimmed.slice('minimumReleaseAge:'.length);
    const commentIndex = rawValue.indexOf('#');
    const cleanValue = (
      commentIndex === -1 ? rawValue : rawValue.slice(0, commentIndex)
    ).trim();

    if (!/^\d+$/u.test(cleanValue)) {
      continue;
    }

    const minutes = Number(cleanValue);
    if (Number.isSafeInteger(minutes) && minutes > 0) {
      return minutes;
    }
  }

  return undefined;
}

/**
 * Computes Renovate's `minimumReleaseAge` in days so it is strictly longer than
 * pnpm's configured `minimumReleaseAge` (DP-7). Defaults to `3` days.
 * @param repoRoot Repository root directory.
 * @returns Release delay in whole days (at least `3`).
 */
export function computeRenovateMinimumReleaseAgeDays(repoRoot: string): number {
  const pnpmMinutes = readPnpmMinimumReleaseAgeMinutes(repoRoot);
  if (pnpmMinutes === undefined) {
    return DEFAULT_RENOVATE_DELAY_DAYS;
  }

  const pnpmDays = Math.ceil(pnpmMinutes / MINUTES_PER_DAY);
  return Math.max(DEFAULT_RENOVATE_DELAY_DAYS, pnpmDays + DELAY_BUFFER_DAYS);
}

/**
 * Writes `.github/renovate.json5` and returns onboarding notes for the Renovate GitHub App.
 * Refuses to create a duplicate configuration when another Renovate config already exists (DP-9).
 * @param ctx Active configure execution context.
 * @returns Summary of written or skipped files and dashboard onboarding links.
 */
async function runRenovateConfigure(
  ctx: ConfigureContext,
): Promise<ToolConfigureResult> {
  const competing = findCompetingRenovateConfigs(ctx.repoRoot);
  if (competing.length > 0) {
    throw new Error(
      `Existing Renovate configuration found (${competing.join(', ')}). Consolidate its rules into ${RENOVATE_CONFIG_PATH} and remove the competing configuration(s) before re-running (DP-9).`,
    );
  }

  const releaseDelayDays = computeRenovateMinimumReleaseAgeDays(ctx.repoRoot);
  const content = renderRenovateConfig(releaseDelayDays);

  const status = await writeManagedFile(ctx, RENOVATE_CONFIG_PATH, content);

  if (status === 'cancelled') {
    return {
      tool: 'renovate',
      writtenFiles: [],
      skippedFiles: [],
      installedPackages: [],
      notes: [],
      cancelled: true,
    };
  }

  return {
    tool: 'renovate',
    writtenFiles: status === 'written' ? [RENOVATE_CONFIG_PATH] : [],
    skippedFiles: status === 'skipped' ? [RENOVATE_CONFIG_PATH] : [],
    installedPackages: [],
    notes: [
      `Install and enable the Renovate GitHub App for this repository: ${RENOVATE_APP_URL}`,
      `Activate your account and manage repositories in the Renovate dashboard: ${RENOVATE_DASHBOARD_URL}`,
    ],
  };
}

/**
 * Tool definition for `famiglio configure renovate`.
 */
export const renovateTool: ToolDefinition = {
  id: 'renovate',
  label: 'Renovate (.github/renovate.json5)',
  summary:
    'Write .github/renovate.json5 and show Renovate GitHub App setup links',
  description:
    'Write the Famiglio .github/renovate.json5 configuration (weekly schedule, minimumReleaseAge strictly longer than pnpm, grouped updates, Commitlint-compatible commits, DP-7/DP-9) and display links to connect the repository in the Renovate GitHub App and web dashboard.',
  usage: 'famiglio configure renovate [options]',
  optionsHelp: [
    {
      flag: '--force',
      description:
        'Overwrite existing .github/renovate.json5 without prompting',
    },
    {
      flag: '-h, --help',
      description: 'Show help for configure renovate',
    },
  ],
  examples: [
    {
      command: 'famiglio configure renovate',
      description: 'Write .github/renovate.json5 (asks before overwriting)',
    },
    {
      command: 'famiglio configure renovate --force',
      description:
        'Write or overwrite .github/renovate.json5 non-interactively',
    },
  ],
  run: runRenovateConfigure,
};
