/**
 * @file The tools whose versions rites knows.
 */

/**
 * A tool, as `rites sync version` takes it.
 */
export interface VersionTool {
  /**
   * The name of its command.
   */
  tool: 'node' | 'pnpm';
  /**
   * The options that only this tool has.
   */
  options: readonly string[];
}

/**
 * The tools to check and to update. Node.js stays on the versions with long
 * support.
 */
export const VERSION_TOOLS: readonly VersionTool[] = [
  { tool: 'node', options: ['--lts'] },
  { tool: 'pnpm', options: [] },
];
