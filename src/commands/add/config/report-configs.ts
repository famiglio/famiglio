/**
 * @file Prints what `add config` did.
 */

import type { ConfigResult } from '../../../core/configs/config-result.ts';
import type { Output } from '../../../core/output/output.ts';

/**
 * Prints what happened to the configuration files.
 * @param result - What happened.
 * @param rivals - Other files that configure the same tools.
 * @param output - Where to print it.
 */
export function reportConfigs(
  result: ConfigResult,
  rivals: readonly string[],
  output: Output,
): void {
  const { added, updated, unchanged, kept } = result;

  if (added.length > 0) {
    output.done(`Added: ${added.join(', ')}`);
  }

  if (updated.length > 0) {
    output.done(`Replaced: ${updated.join(', ')}`);
  }

  if (unchanged.length > 0) {
    output.done(`Already the same as spellbook: ${unchanged.join(', ')}`);
  }

  if (kept.length > 0) {
    output.warn(`these files stay as they are: ${kept.join(', ')}`);
  }

  if (rivals.length > 0) {
    output.warn(
      `these files configure the same tools, which read only one: ${rivals.join(', ')}. Move what you need from them, and delete them.`,
    );
  }
}
