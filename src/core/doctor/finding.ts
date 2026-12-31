/**
 * @file What a check of `doctor` can find.
 */

/**
 * What a check can find. Only `ok` is not a problem. `removed` means that the
 * repository of the thing does not have it any more, and `unknown` that the
 * check could not run.
 */
export type Status =
  'ok' | 'missing' | 'old' | 'edited' | 'removed' | 'off' | 'unknown';

/**
 * What `doctor` found about one thing.
 */
export interface Finding {
  /**
   * The part of the project.
   */
  part: 'standards' | 'skills' | 'config' | 'plugin' | 'versions';
  /**
   * The name of the thing, such as `git-commits` or `node`, or null for the
   * whole part.
   */
  name: string | null;
  /**
   * What the check found.
   */
  status: Status;
  /**
   * The same, for a person.
   */
  message: string;
  /**
   * The command or the action that fixes it, or null when all is well.
   */
  fix: string | null;
}
