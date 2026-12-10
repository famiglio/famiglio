/**
 * @file Tool runner for `famiglio configure renovate` (writes `.github/renovate.json5`, DP-9).
 */

import { writeManagedFile } from '../fs-utils.js';
import {
  RENOVATE_APP_URL,
  RENOVATE_CONFIG_TEMPLATE,
  RENOVATE_DASHBOARD_URL,
} from '../templates.js';
import type {
  ConfigureContext,
  ToolConfigureResult,
  ToolDefinition,
} from '../types.js';

const RENOVATE_CONFIG_PATH = '.github/renovate.json5';

/**
 * Writes `.github/renovate.json5` and returns onboarding notes for the Renovate GitHub App.
 * @param ctx Active configure execution context.
 * @returns Summary of written or skipped files and dashboard onboarding links.
 */
async function runRenovateConfigure(
  ctx: ConfigureContext,
): Promise<ToolConfigureResult> {
  const status = await writeManagedFile(
    ctx,
    RENOVATE_CONFIG_PATH,
    RENOVATE_CONFIG_TEMPLATE,
  );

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
    'Write the Famiglio .github/renovate.json5 configuration (weekly schedule, minimumReleaseAge, grouped updates, Commitlint-compatible commits, DP-9) and display links to connect the repository in the Renovate GitHub App and web dashboard.',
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
