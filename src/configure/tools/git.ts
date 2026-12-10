/**
 * @file Tool runner for `famiglio configure git` (writes `.gitattributes`, RB-8).
 */

import { writeManagedFile } from '../fs-utils.js';
import { GITATTRIBUTES_TEMPLATE } from '../templates.js';
import type {
  ConfigureContext,
  ToolConfigureResult,
  ToolDefinition,
} from '../types.js';

const GITATTRIBUTES_PATH = '.gitattributes';

/**
 * Configures `.gitattributes` inside the target repository.
 * @param ctx Active configure execution context.
 * @returns Summary of written or skipped files.
 */
async function runGitConfigure(
  ctx: ConfigureContext,
): Promise<ToolConfigureResult> {
  const status = await writeManagedFile(
    ctx,
    GITATTRIBUTES_PATH,
    GITATTRIBUTES_TEMPLATE,
  );

  if (status === 'cancelled') {
    return {
      tool: 'git',
      writtenFiles: [],
      skippedFiles: [],
      installedPackages: [],
      notes: [],
      cancelled: true,
    };
  }

  return {
    tool: 'git',
    writtenFiles: status === 'written' ? [GITATTRIBUTES_PATH] : [],
    skippedFiles: status === 'skipped' ? [GITATTRIBUTES_PATH] : [],
    installedPackages: [],
    notes: [],
  };
}

/**
 * Tool definition for `famiglio configure git`.
 */
export const gitTool: ToolDefinition = {
  id: 'git',
  label: 'Git (.gitattributes)',
  summary: 'Write .gitattributes for line endings, diffs, and lock files',
  description:
    'Write the Famiglio .gitattributes file for consistent LF line endings, language-aware diffs, binary rules, and generated lock-file markers (RB-8).',
  usage: 'famiglio configure git [options]',
  optionsHelp: [
    {
      flag: '--force',
      description: 'Overwrite existing .gitattributes without prompting',
    },
    {
      flag: '-h, --help',
      description: 'Show help for configure git',
    },
  ],
  examples: [
    {
      command: 'famiglio configure git',
      description: 'Write .gitattributes (asks before overwriting)',
    },
    {
      command: 'famiglio configure git --force',
      description: 'Write or overwrite .gitattributes non-interactively',
    },
  ],
  run: runGitConfigure,
};
