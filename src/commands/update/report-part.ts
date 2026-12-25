/**
 * @file Prints what `famiglio update` did with one part.
 */

import type { Output } from '../../core/output/output.ts';
import type { PartResult } from './part-result.ts';

/**
 * Prints what changed, and what a person still has to do.
 * @param name - Which part, such as `skills`.
 * @param result - What happened.
 * @param isDryRun - True when nothing was written.
 * @param output - Where to print it.
 */
export function reportPart(
  name: string,
  result: PartResult,
  isDryRun: boolean,
  output: Output,
): void {
  const { changed, left } = result;
  const names = changed.map((finding) => finding.name).join(', ');

  if (changed.length > 0) {
    output.done(`${isDryRun ? 'Would update' : 'Updated'} ${name}: ${names}`);
  } else if (left.length === 0) {
    output.done(`Already up to date: ${name}`);
  }

  // Each thing that stays needs its own reason, and its own way out.
  for (const finding of left) {
    const thing = finding.name === null ? name : `${name}, ${finding.name}`;

    output.warn(
      `${thing}: ${finding.message}${finding.fix === null ? '' : `\n  Next: ${finding.fix}`}`,
    );
  }
}
