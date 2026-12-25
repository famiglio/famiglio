/**
 * @file What one part of `famiglio update` did.
 */

import type { Finding } from '../../core/doctor/finding.ts';

/**
 * What one part did, or would do in a dry run.
 */
export interface PartResult {
  /**
   * What it updated, with what `doctor` says about the old one.
   */
  changed: Finding[];
  /**
   * What stays as it is, and still needs a person.
   */
  left: Finding[];
}
