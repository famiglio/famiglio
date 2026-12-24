/**
 * @file Prints what `add standards` did.
 */

import type { CommandContext } from '../../../core/args/command-context.ts';
import type { AddResult } from '../../../core/standards/add-result.ts';

/**
 * Prints what happened to the standards.
 * @param result - What happened.
 * @param version - The version of rede.
 * @param context - Where to print it.
 */
export function reportStandards(
  result: AddResult,
  version: string,
  context: CommandContext,
): void {
  const { output } = context;
  const { added, updated, unchanged, missingLinks } = result;

  if (added.length > 0) {
    output.done(`Added from rede ${version}: ${added.join(', ')}`);
  }

  if (updated.length > 0) {
    output.done(`Updated to rede ${version}: ${updated.join(', ')}`);
  }

  if (unchanged.length > 0) {
    output.done(`Already the same as rede ${version}: ${unchanged.join(', ')}`);
  }

  if (missingLinks.length > 0) {
    output.warn(
      `they link to standards that the project does not have. To add them: famiglio add standards ${missingLinks.join(' ')}`,
    );
  }
}
