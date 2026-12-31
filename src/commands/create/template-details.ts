/**
 * @file What `create` does differently for each template.
 */

import type { Need } from '../../core/process/check-programs.ts';
import type { TemplateName } from './templates.ts';

/**
 * What a template needs, other than its files.
 */
export interface TemplateDetails {
  /**
   * What the template is for, in a few words, for the list of the question.
   */
  summary: string;
  /**
   * The kinds of project in rede, which choose the standards. Each kind also
   * brings the standards for all projects.
   */
  kinds: readonly string[];
  /**
   * The scripts that must pass before the first commit.
   */
  checks: readonly string[];
  /**
   * The program that installs the packages of another language, after pnpm. It
   * also writes their lock file.
   */
  installer?: Need & { args: readonly string[] };
}

/**
 * The details of each template.
 */
export const TEMPLATE_DETAILS: Record<TemplateName, TemplateDetails> = {
  base: {
    summary: 'a repository in any language, without code',
    kinds: ['all'],
    checks: [],
  },
  node: {
    summary: 'a Node.js project in TypeScript, with Vitest',
    kinds: ['node'],
    checks: ['lint+fmt:check', 'lint:types', 'test'],
  },
  monorepo: {
    summary: 'several apps and packages, with a pnpm workspace and Turborepo',
    kinds: ['node', 'monorepo'],
    checks: ['lint+fmt:check', 'lint:types', 'test'],
  },
  nextjs: {
    summary: 'a Next.js app in TypeScript, with the App Router and Vitest',
    kinds: ['node', 'web'],
    checks: ['lint+fmt:check', 'lint:types', 'test', 'build'],
  },
  'nextjs-monorepo': {
    summary: 'a monorepo with a Next.js app and a package that it uses',
    kinds: ['node', 'monorepo', 'web'],
    checks: ['lint+fmt:check', 'lint:types', 'test', 'build'],
  },
  python: {
    summary: 'a Python project, with uv, Ruff, mypy and pytest',
    kinds: ['python'],
    checks: ['lint+fmt:check', 'lint:types', 'test'],
    installer: {
      program: 'uv',
      args: ['sync'],
      why: 'to install Python and its packages',
    },
  },
};
