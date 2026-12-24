/**
 * @file The check of the version of one tool, with rites.
 */

import { isRecord } from '../json/is-record.ts';
import { parseJson } from '../json/parse-json.ts';
import { run } from '../process/run.ts';
import type { Finding } from './finding.ts';

/**
 * Asks rites about one tool.
 * @param tool - Which one, by the name of its command.
 * @param options - The options that only this tool has.
 * @param rites - The path of the script of rites.
 * @param project - The folder of the project.
 * @param env - The environment, for rites.
 * @returns If the version is the latest, and how to update it.
 */
export async function checkVersion(
  tool: 'node' | 'pnpm',
  options: readonly string[],
  rites: string,
  project: string,
  env: NodeJS.ProcessEnv,
): Promise<Finding> {
  const args = ['sync', 'version', tool, ...options];

  // Ask rites, which only reads without --fix.
  const result = await run('node', [rites, ...args, '--json'], {
    cwd: project,
    env,
  });
  const answer = parseJson(result.stdout);
  const latest = answer?.['latest'];
  const base = { part: 'versions', name: tool } as const;

  // 0 and 1 are answers. With the others, or without JSON, rites did not run.
  if (typeof latest !== 'string' || (result.code !== 0 && result.code !== 1)) {
    return {
      ...base,
      status: 'unknown',
      message: `rites could not check it: ${result.stderr.trim() || 'it gave no answer that famiglio can read'}`,
      fix: 'Check your connection, and that @famiglio/rites is 0.10.0 or later.',
    };
  }

  if (result.code === 0) {
    return {
      ...base,
      status: 'ok',
      message: `${latest} is the latest.`,
      fix: null,
    };
  }

  // Show each place that has a version, because they can differ.
  const current = isRecord(answer?.['current']) ? answer['current'] : {};
  const versions = Object.entries(current).map(
    ([place, version]) =>
      `${place} has ${version === null ? 'no version' : String(version)}`,
  );

  return {
    ...base,
    status: 'old',
    message: `The latest is ${latest}: ${versions.join(', ')}.`,
    fix: `pnpm exec rites ${args.join(' ')} --fix`,
  };
}
