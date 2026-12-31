/**
 * @file The templates that `create` knows.
 */

/**
 * The templates that `create` knows.
 */
export const TEMPLATES = [
  'base',
  'node',
  'monorepo',
  'nextjs',
  'nextjs-monorepo',
  'python',
] as const;

/**
 * The name of a template.
 */
export type TemplateName = (typeof TEMPLATES)[number];
