/**
 * @file Central registry of all tools supported by `famiglio configure`.
 */

import { editorTool } from './tools/editor.js';
import { gitTool } from './tools/git.js';
import { renovateTool } from './tools/renovate.js';
import type { ConfigureToolId, ToolDefinition } from './types.js';

/**
 * Ordered list of all registered `famiglio configure` tool definitions.
 */
export const CONFIGURE_TOOLS: readonly ToolDefinition[] = [
  gitTool,
  editorTool,
  renovateTool,
];

const TOOL_BY_ID: Readonly<Record<ConfigureToolId, ToolDefinition>> = {
  git: gitTool,
  editor: editorTool,
  renovate: renovateTool,
};

/**
 * Type guard checking whether `value` is a supported {@link ConfigureToolId}.
 * @param value Candidate tool name from CLI arguments.
 * @returns True when `value` matches a registered tool identifier.
 */
export function isConfigureToolId(value: string): value is ConfigureToolId {
  return Object.hasOwn(TOOL_BY_ID, value);
}

/**
 * Returns the {@link ToolDefinition} registered for `id`.
 * @param id Validated tool identifier.
 * @returns Matching {@link ToolDefinition}.
 */
export function getConfigureTool(id: ConfigureToolId): ToolDefinition {
  return TOOL_BY_ID[id];
}
