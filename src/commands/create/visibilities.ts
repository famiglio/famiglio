/**
 * @file Who can see the repository that `create` makes on GitHub.
 */

/**
 * Who can see the new repository on GitHub.
 */
export const VISIBILITIES = ['private', 'public'] as const;

/**
 * One of the visibilities.
 */
export type Visibility = (typeof VISIBILITIES)[number];
