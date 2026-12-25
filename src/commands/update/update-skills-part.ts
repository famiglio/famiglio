/**
 * @file `famiglio update skills`: the agent skills of the Famiglio
 *   repositories. The skills of others stay as they are.
 */

import { describeSkill } from '../../core/doctor/describe-skill.ts';
import { readText } from '../../core/files/read-text.ts';
import { resolveInside } from '../../core/files/resolve-inside.ts';
import { checkPrograms } from '../../core/process/check-programs.ts';
import { checkSkills } from '../../core/skills/check-skills.ts';
import { restoreSkills } from '../../core/skills/restore-skills.ts';
import { updateSkills } from '../../core/skills/update-skills.ts';
import type { PartResult } from './part-result.ts';
import { splitFindings } from './split-findings.ts';
import type { UpdateRequest } from './update-request.ts';

/**
 * Updates the skills that the project has. It adds no new ones.
 * @param request - The project and the options.
 * @returns What it did, or undefined when the project has no skills of ours.
 */
export async function updateSkillsPart(
  request: UpdateRequest,
): Promise<PartResult | undefined> {
  const { project, env, searchPath, isDryRun, shouldForce } = request;

  // 1. Without the record there are no skills, and npx is not needed.
  if (
    (await readText(resolveInside(project, 'skills-lock.json'))) === undefined
  ) {
    return undefined;
  }

  // 2. Ask `skills` about the skills of the project, and keep only ours.
  await checkPrograms(
    [{ program: 'npx', why: 'to update the skills' }],
    searchPath,
  );

  const all = (await checkSkills(project, env)) ?? [];
  const ours = all.filter((skill) =>
    String(skill['source']).startsWith('famiglio/'),
  );

  if (ours.length === 0) {
    return undefined;
  }

  // 3. Decide what to change.
  const { changed, left } = splitFindings(
    ours.map((skill) => describeSkill(skill)),
    shouldForce,
  );

  if (isDryRun) {
    return { changed, left };
  }

  const toChange = ours.filter((skill) =>
    changed.some(({ name }) => name === skill['name']),
  );

  // 4. Update the ones that have a newer version.
  const old = toChange.filter((skill) => skill['status'] === 'outdated');
  const updated = await updateSkills(
    old.map((skill) => String(skill['name'])),
    project,
    env,
  );

  // 5. With --force, put back the edited ones that have no newer version.
  const edited = toChange.filter((skill) => skill['status'] !== 'outdated');

  const sources = new Set(edited.map((skill) => String(skill['source'])));

  for (const source of sources) {
    const names = edited
      .filter((skill) => skill['source'] === source)
      .map((skill) => String(skill['name']));

    await restoreSkills(source, names, project, env);
    updated.push(...names);
  }

  // 6. Say which ones `skills` did not update.
  const failed = changed.filter(({ name }) => !updated.includes(String(name)));

  return {
    changed: changed.filter((finding) => !failed.includes(finding)),
    left: [
      ...left,
      ...failed.map((finding) => ({
        ...finding,
        message: `skills did not update it. ${finding.message}`,
        fix: `npx skills update ${String(finding.name)}`,
      })),
    ],
  };
}
