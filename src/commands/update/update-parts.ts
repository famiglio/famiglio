/**
 * @file The parts that `famiglio update` knows.
 */

import type { PartResult } from './part-result.ts';
import { updateConfigPart } from './update-config-part.ts';
import type { UpdateRequest } from './update-request.ts';
import { updateSkillsPart } from './update-skills-part.ts';
import { updateStandardsPart } from './update-standards-part.ts';
import { updateVersionsPart } from './update-versions-part.ts';

/**
 * A part of the project that `famiglio update` can update.
 */
export interface UpdatePart {
  /**
   * The name, as the person types it.
   */
  name: 'standards' | 'skills' | 'config' | 'versions';
  /**
   * How a project without this part gets it.
   */
  add: string;
  /**
   * Updates the part. It gives undefined when the project does not have it.
   */
  update(request: UpdateRequest): Promise<PartResult | undefined>;
}

/**
 * The parts, in the order of the work.
 */
export const UPDATE_PARTS: readonly UpdatePart[] = [
  {
    name: 'standards',
    add: 'famiglio add standards',
    update: updateStandardsPart,
  },
  { name: 'skills', add: 'famiglio add skills', update: updateSkillsPart },
  { name: 'config', add: 'famiglio add config', update: updateConfigPart },
  {
    name: 'versions',
    add: 'pnpm add -D @famiglio/rites',
    update: updateVersionsPart,
  },
];
