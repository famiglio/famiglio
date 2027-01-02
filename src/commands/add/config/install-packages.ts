/**
 * @file Installs the packages of the configurations with pnpm.
 */

import type { CommandContext } from '../../../core/args/command-context.ts';
import type { ConfigName } from '../../../core/configs/configs.ts';
import { missingPackages } from '../../../core/configs/missing-packages.ts';
import { checkPrograms } from '../../../core/process/check-programs.ts';
import { runOrFail } from '../../../core/process/run-or-fail.ts';

/**
 * Installs the packages that the project does not have. Without any, it does
 * not need pnpm.
 * @param project - The folder of the project.
 * @param names - The configurations.
 * @param context - The output and the settings.
 */
export async function installPackages(
  project: string,
  names: readonly ConfigName[],
  context: CommandContext,
): Promise<void> {
  const packages = await missingPackages(project, names);

  if (packages.length === 0) {
    return;
  }

  await checkPrograms(
    [{ program: 'pnpm', why: 'to install the packages' }],
    context.settings.path,
  );

  // In a monorepo, the shared tools belong to the main package.
  await context.output.during(
    `Installing ${packages.join(', ')}`,
    async (onLine) =>
      runOrFail(
        'pnpm',
        ['add', '--save-dev', '--ignore-workspace-root-check', ...packages],
        { cwd: project, env: context.env, onLine },
      ),
  );
}
