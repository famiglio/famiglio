/**
 * @file What the person wants to create.
 */

import type { Rede } from '../../core/rede/rede.ts';
import type { SkillSource } from '../../core/skills/skill-sources.ts';
import type { TemplateName } from './templates.ts';
import type { Visibility } from './visibilities.ts';

/**
 * What the person wants to create.
 */
export interface CreateRequest {
  /**
   * The absolute path of the new folder.
   */
  target: string;
  /**
   * The name of the project, from its folder.
   */
  name: string;
  /**
   * The template to use.
   */
  template: TemplateName;
  /**
   * What the project is, in one line.
   */
  description: string;
  /**
   * The GitHub user or organization that owns the project.
   */
  owner: string;
  /**
   * The standards to add, or undefined to add none.
   */
  rede: Rede | undefined;
  /**
   * The tools that give their agent skills to the project.
   */
  skills: SkillSource[];
  /**
   * True to install the tools of the project.
   */
  install: boolean;
  /**
   * Who can see the repository on GitHub, or undefined to create none there.
   */
  github: Visibility | undefined;
}
