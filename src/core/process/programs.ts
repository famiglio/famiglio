/**
 * @file The programs that famiglio can start, and where to get them.
 */

/**
 * The programs that `famiglio` can start, and where to get them.
 */
export const PROGRAMS = {
  claude: 'https://code.claude.com/docs/en/setup',
  gh: 'https://cli.github.com',
  git: 'https://git-scm.com/downloads',
  node: 'https://nodejs.org/en/download',
  npx: 'https://nodejs.org/en/download',
  pnpm: 'https://pnpm.io/installation',
  uv: 'https://docs.astral.sh/uv/getting-started/installation/',
} as const;

/**
 * The name of a program that `famiglio` can start.
 */
export type Program = keyof typeof PROGRAMS;
