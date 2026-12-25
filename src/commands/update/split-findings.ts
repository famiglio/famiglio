/**
 * @file Decides what `famiglio update` changes, from what `doctor` finds.
 */

import type { Finding } from '../../core/doctor/finding.ts';
import type { PartResult } from './part-result.ts';

/**
 * Splits the problems in the ones to update and the ones to leave. What is well
 * is in neither.
 * @param findings - What the checks of `doctor` found.
 * @param shouldForce - True to replace what somebody edited.
 * @returns The two lists.
 */
export function splitFindings(
  findings: readonly Finding[],
  shouldForce: boolean,
): PartResult {
  const canUpdate = ({ status }: Finding): boolean =>
    status === 'old' || (status === 'edited' && shouldForce);

  return {
    changed: findings.filter((finding) => canUpdate(finding)),
    left: findings.filter(
      (finding) => finding.status !== 'ok' && !canUpdate(finding),
    ),
  };
}
