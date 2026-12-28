/**
 * @file What `create` does differently for each template.
 */

import type { TemplateName } from './templates.ts';

/**
 * What a template needs, other than its files.
 */
export interface TemplateDetails {
  /**
   * The kinds of project in rede, which choose the standards. Each kind also
   * brings the standards for all projects.
   */
  kinds: readonly string[];
  /**
   * The scripts that must pass before the first commit.
   */
  checks: readonly string[];
}

/**
 * The details of each template.
 */
export const TEMPLATE_DETAILS: Record<TemplateName, TemplateDetails> = {
  base: { kinds: ['all'], checks: [] },
  node: { kinds: ['node'], checks: ['lint+fmt:check', 'lint:types', 'test'] },
  monorepo: {
    kinds: ['node', 'monorepo'],
    checks: ['lint+fmt:check', 'lint:types', 'test'],
  },
};
