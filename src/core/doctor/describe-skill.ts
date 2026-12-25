/**
 * @file Turns what `skills` says about one skill into a finding of `doctor`.
 */

import { SKILLS } from '../skills/skill-sources.ts';
import type { Finding } from './finding.ts';

/**
 * The reason that `skills` gives for a skill that its repository deleted.
 */
const DELETED = 'Deleted upstream';

/**
 * Describes one skill, with the command that fixes it.
 * @param skill - An entry of `skills check --json`.
 * @returns The finding.
 */
export function describeSkill(skill: Record<string, unknown>): Finding {
  // `skills` gives data from outside, so nothing here has a known type.
  const name = String(skill['name']);
  const source = String(skill['source']);
  const ours = SKILLS.find((known) => source === `famiglio/${known}`);

  // famiglio updates only the skills of its own tools.
  const update =
    ours === undefined
      ? `npx skills update ${name}`
      : `famiglio add skills ${ours}`;
  const base = { part: 'skills', name } as const;

  // Its repository deleted it, so no update can help: only a person can decide
  // to lose the changes.
  if (skill['status'] === 'skipped' && skill['reason'] === DELETED) {
    const warning =
      skill['modified'] === true
        ? ' Somebody edited it: first keep what you need.'
        : '';

    return {
      ...base,
      status: 'removed',
      message: `${source} does not have this skill any more.${warning}`,
      fix: `npx skills remove ${name}`,
    };
  }

  // The changes come first: an old skill with changes is a skill to keep.
  if (skill['modified'] === true) {
    return {
      ...base,
      status: 'edited',
      message: `Somebody edited this skill of ${source}. An update loses the changes.`,
      fix:
        ours === undefined
          ? `Undo the changes, or keep them: npx skills check ${name}`
          : `${update} --force`,
    };
  }

  // Turn each status of `skills` into one of ours.
  switch (skill['status']) {
    case 'up_to_date': {
      return {
        ...base,
        status: 'ok',
        message: `It is the latest of ${source}.`,
        fix: null,
      };
    }

    case 'outdated': {
      return {
        ...base,
        status: 'old',
        message: `${source} has a newer one.`,
        fix: update,
      };
    }

    case 'missing': {
      return {
        ...base,
        status: 'missing',
        message: 'It is in skills-lock.json, but its files are missing.',
        fix: 'npx skills install',
      };
    }

    default: {
      const reason = skill['error'] ?? skill['reason'] ?? 'no reason given';

      return {
        ...base,
        status: 'unknown',
        message: `skills could not check it: ${String(reason)}`,
        fix: `npx skills check ${name}`,
      };
    }
  }
}
