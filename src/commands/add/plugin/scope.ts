/**
 * @file Where the plugin can go: in the project, or for the person.
 */

/**
 * Where the plugin can go. The first one is the default.
 */
export const SCOPES = ['project', 'user'] as const;

export type Scope = (typeof SCOPES)[number];
