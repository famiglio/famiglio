/**
 * @file Idempotent helpers for inspecting `package.json`, reading installed package
 * `peerDependencies`, adding missing `scripts`, and updating `pnpm-workspace.yaml`.
 */

import fs from 'node:fs';

import { readInstalledPackageFile, resolveRepoFile } from './fs-utils.js';

/**
 * Checks whether an unknown value is a plain key-value record.
 * @param value Candidate value.
 * @returns True when `value` is a non-null, non-array object.
 */
function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Strips an inline unquoted `#` comment from a YAML line fragment in linear time.
 * @param raw Raw YAML fragment.
 * @returns Trimmed text before any unquoted `#` comment.
 */
function stripYamlComment(raw: string): string {
  let quote: string | undefined;
  for (let index = 0; index < raw.length; index += 1) {
    const char = raw[index];
    if (quote !== undefined) {
      if (char === quote) {
        quote = undefined;
      }
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      continue;
    }
    if (char === '#') {
      return raw.slice(0, index).trim();
    }
  }
  return raw.trim();
}

/**
 * Removes one matching pair of single or double quotes around a YAML scalar.
 * @param value Trimmed YAML scalar.
 * @returns Unquoted scalar string.
 */
function unquoteYamlScalar(value: string): string {
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replaceAll("''", "'");
  }
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    return value.slice(1, -1);
  }
  return value;
}

/**
 * Formats a YAML single-quoted string literal safely.
 * @param value Raw string value.
 * @returns Single-quoted YAML literal.
 */
function quoteYamlSingle(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

/**
 * Formats a YAML mapping key, single-quoting scoped or special keys such as `@swc/core`.
 * @param key Mapping key name.
 * @returns YAML-safe key string.
 */
function formatYamlMappingKey(key: string): string {
  return /^[A-Za-z0-9_-]+$/u.test(key) ? key : quoteYamlSingle(key);
}

/**
 * Reads and parses `{repoRoot}/package.json` safely as a plain JSON object.
 * @param repoRoot Repository root directory.
 * @returns Parsed object and resolved path, or `undefined` if `package.json` is absent.
 */
function readPackageJsonRecord(
  repoRoot: string,
):
  | { readonly path: string; readonly data: Record<string, unknown> }
  | undefined {
  const manifestPath = resolveRepoFile(repoRoot, 'package.json');
  if (!fs.existsSync(manifestPath)) {
    return undefined;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (error: unknown) {
    throw new Error(`Could not parse "${manifestPath}" as JSON.`, {
      cause: error,
    });
  }

  if (!isPlainRecord(parsed)) {
    throw new Error(`Expected "${manifestPath}" to contain a JSON object.`);
  }

  return { path: manifestPath, data: parsed };
}

/**
 * Reads all declared `dependencies` and `devDependencies` from `{repoRoot}/package.json`.
 * @param repoRoot Repository root directory.
 * @returns Map of package name to declared version range (empty if `package.json` is absent).
 */
export function readDeclaredDependencies(
  repoRoot: string,
): ReadonlyMap<string, string> {
  const manifest = readPackageJsonRecord(repoRoot);
  const declared = new Map<string, string>();
  if (manifest === undefined) {
    return declared;
  }

  for (const field of ['dependencies', 'devDependencies'] as const) {
    const section = manifest.data[field];
    if (!isPlainRecord(section)) {
      continue;
    }
    for (const [name, version] of Object.entries(section)) {
      if (typeof version === 'string') {
        declared.set(name, version);
      }
    }
  }

  return declared;
}

/**
 * Checks whether `packageName` is declared in `dependencies` or `devDependencies`
 * of `{repoRoot}/package.json`.
 * @param repoRoot Repository root directory.
 * @param packageName npm package name to look up.
 * @returns True when the package is already declared.
 */
export function hasDeclaredDependency(
  repoRoot: string,
  packageName: string,
): boolean {
  return readDeclaredDependencies(repoRoot).has(packageName);
}

/**
 * Reads a `peerDependencies` version range from an installed package's `package.json`
 * inside `{repoRoot}/node_modules` (IV-6 safe).
 * @param repoRoot Repository root directory.
 * @param packageName Installed package name (for example `` `@famiglio/prettier-config` ``).
 * @param peerName Peer dependency package name (for example `prettier`).
 * @returns Declared peer version range, or `undefined` if absent.
 */
export function readInstalledPackagePeerDependency(
  repoRoot: string,
  packageName: string,
  peerName: string,
): string | undefined {
  const raw = readInstalledPackageFile(repoRoot, packageName, 'package.json');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error: unknown) {
    throw new Error(
      `Could not parse package.json for installed package "${packageName}".`,
      { cause: error },
    );
  }

  if (!isPlainRecord(parsed)) {
    return undefined;
  }

  const peers = parsed['peerDependencies'];
  if (!isPlainRecord(peers)) {
    return undefined;
  }

  const version = peers[peerName];
  return typeof version === 'string' && version.trim() !== ''
    ? version.trim()
    : undefined;
}

/**
 * Idempotently adds missing `scripts` entries to `{repoRoot}/package.json` without
 * overwriting existing user-defined scripts.
 * @param repoRoot Repository root directory.
 * @param scriptsToAdd Record of script names to commands.
 * @returns Names of scripts that were added (empty when all already existed).
 */
export function ensurePackageScripts(
  repoRoot: string,
  scriptsToAdd: Readonly<Record<string, string>>,
): readonly string[] {
  const manifest = readPackageJsonRecord(repoRoot);
  if (manifest === undefined) {
    throw new Error(
      `No package.json found in "${repoRoot}". Cannot add scripts.`,
    );
  }

  const rawScripts = manifest.data['scripts'];
  if (rawScripts !== undefined && !isPlainRecord(rawScripts)) {
    throw new Error(
      `Expected "scripts" in "${manifest.path}" to be a JSON object.`,
    );
  }

  const nextScripts: Record<string, unknown> =
    rawScripts === undefined ? {} : { ...rawScripts };
  const added: string[] = [];

  for (const [name, command] of Object.entries(scriptsToAdd)) {
    if (Object.hasOwn(nextScripts, name)) {
      continue;
    }
    nextScripts[name] = command;
    added.push(name);
  }

  if (added.length === 0) {
    return added;
  }

  const updated: Record<string, unknown> = {
    ...manifest.data,
    scripts: nextScripts,
  };
  fs.writeFileSync(
    manifest.path,
    `${JSON.stringify(updated, null, 2)}\n`,
    'utf8',
  );
  return added;
}

/**
 * Splits a YAML file's content into lines without a trailing sentinel empty line.
 * @param content Raw UTF-8 file text.
 * @returns Array of lines.
 */
function splitYamlLines(content: string): string[] {
  if (content === '') {
    return [];
  }
  const normalized = content.replaceAll('\r\n', '\n');
  const trimmedEnd = normalized.endsWith('\n')
    ? normalized.slice(0, -1)
    : normalized;
  return trimmedEnd.split('\n');
}

/**
 * Locates a top-level YAML section header (`<key>:`) and the exclusive end line of its body.
 * @param lines Document lines.
 * @param key Top-level YAML key name.
 * @returns Section line bounds and inline text after `:`, or `undefined` if absent.
 */
function findTopLevelYamlSection(
  lines: readonly string[],
  key: string,
):
  | {
      readonly headerIndex: number;
      readonly endIndex: number;
      readonly inlineValue: string;
    }
  | undefined {
  const prefix = `${key}:`;
  let headerIndex = -1;
  let inlineValue = '';

  for (const [index, line] of lines.entries()) {
    if (line === undefined || line.startsWith(' ') || line.startsWith('\t')) {
      continue;
    }
    const trimmed = line.trim();
    if (!trimmed.startsWith(prefix)) {
      continue;
    }
    headerIndex = index;
    inlineValue = stripYamlComment(trimmed.slice(prefix.length));
    break;
  }

  if (headerIndex === -1) {
    return undefined;
  }

  let endIndex = lines.length;
  for (let index = headerIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (line === undefined) {
      continue;
    }
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) {
      continue;
    }
    if (!line.startsWith(' ') && !line.startsWith('\t')) {
      endIndex = index;
      break;
    }
  }

  while (endIndex > headerIndex + 1 && lines[endIndex - 1]?.trim() === '') {
    endIndex -= 1;
  }

  return { headerIndex, endIndex, inlineValue };
}

/**
 * Parses a YAML inline array (`['a', 'b']`) into unquoted scalar entries.
 * @param inlineValue Trimmed inline YAML value.
 * @returns Parsed string items, or `undefined` if `inlineValue` is not an inline array.
 */
function parseInlineYamlArray(inlineValue: string): string[] | undefined {
  if (!inlineValue.startsWith('[') || !inlineValue.endsWith(']')) {
    return undefined;
  }
  const inner = inlineValue.slice(1, -1).trim();
  return inner === ''
    ? []
    : inner
        .split(',')
        .map((part) => unquoteYamlScalar(part.trim()))
        .filter((part) => part.length > 0);
}

/**
 * Idempotently adds missing entries to `publicHoistPattern` in `{repoRoot}/pnpm-workspace.yaml`.
 * Creates `pnpm-workspace.yaml` when absent and preserves existing comments and other sections.
 * @param repoRoot Repository root directory.
 * @param patterns Hoist pattern strings to ensure (for example `*prettier-plugin-*`).
 * @returns Patterns added to `pnpm-workspace.yaml` (empty when all already existed).
 */
export function ensurePnpmWorkspaceHoistPatterns(
  repoRoot: string,
  patterns: readonly string[],
): readonly string[] {
  if (patterns.length === 0) {
    return [];
  }

  const workspacePath = resolveRepoFile(repoRoot, 'pnpm-workspace.yaml');
  const existingContent = fs.existsSync(workspacePath)
    ? fs.readFileSync(workspacePath, 'utf8')
    : '';
  const lines = splitYamlLines(existingContent);
  const section = findTopLevelYamlSection(lines, 'publicHoistPattern');

  if (section === undefined) {
    const nextLines = [...lines];
    if (nextLines.length > 0 && nextLines.at(-1)?.trim() !== '') {
      nextLines.push('');
    }
    nextLines.push(
      'publicHoistPattern:',
      ...patterns.map((pattern) => `  - ${quoteYamlSingle(pattern)}`),
    );
    fs.writeFileSync(workspacePath, `${nextLines.join('\n')}\n`, 'utf8');
    return [...patterns];
  }

  const inlineItems = parseInlineYamlArray(section.inlineValue);
  if (inlineItems !== undefined) {
    const existingSet = new Set(inlineItems);
    const missing = patterns.filter((pattern) => !existingSet.has(pattern));
    if (missing.length === 0) {
      return [];
    }

    const combined = [...inlineItems, ...missing];
    const replacement = [
      'publicHoistPattern:',
      ...combined.map((pattern) => `  - ${quoteYamlSingle(pattern)}`),
    ];
    const nextLines = [
      ...lines.slice(0, section.headerIndex),
      ...replacement,
      ...lines.slice(section.headerIndex + 1),
    ];
    fs.writeFileSync(workspacePath, `${nextLines.join('\n')}\n`, 'utf8');
    return missing;
  }

  const existingPatterns = new Set<string>();
  for (
    let index = section.headerIndex + 1;
    index < section.endIndex;
    index += 1
  ) {
    const trimmed = lines[index]?.trim() ?? '';
    if (!trimmed.startsWith('-')) {
      continue;
    }
    const scalar = unquoteYamlScalar(stripYamlComment(trimmed.slice(1)));
    if (scalar.length > 0) {
      existingPatterns.add(scalar);
    }
  }

  const missing = patterns.filter((pattern) => !existingPatterns.has(pattern));
  if (missing.length === 0) {
    return [];
  }

  const additions = missing.map((pattern) => `  - ${quoteYamlSingle(pattern)}`);
  const nextLines = [
    ...lines.slice(0, section.endIndex),
    ...additions,
    ...lines.slice(section.endIndex),
  ];
  fs.writeFileSync(workspacePath, `${nextLines.join('\n')}\n`, 'utf8');
  return missing;
}

/**
 * Idempotently adds missing package entries to `allowBuilds` in `{repoRoot}/pnpm-workspace.yaml`
 * without overriding any existing user decision (DP-3).
 * @param repoRoot Repository root directory.
 * @param entries Map of package names to `true` or `false`.
 * @returns Package names added to `allowBuilds` (empty when all already existed).
 */
export function ensurePnpmWorkspaceAllowBuilds(
  repoRoot: string,
  entries: Readonly<Record<string, boolean>>,
): readonly string[] {
  const desiredEntries = Object.entries(entries);
  if (desiredEntries.length === 0) {
    return [];
  }

  const workspacePath = resolveRepoFile(repoRoot, 'pnpm-workspace.yaml');
  const existingContent = fs.existsSync(workspacePath)
    ? fs.readFileSync(workspacePath, 'utf8')
    : '';
  const lines = splitYamlLines(existingContent);
  const section = findTopLevelYamlSection(lines, 'allowBuilds');

  if (section === undefined) {
    const nextLines = [...lines];
    if (nextLines.length > 0 && nextLines.at(-1)?.trim() !== '') {
      nextLines.push('');
    }
    nextLines.push(
      'allowBuilds:',
      ...desiredEntries.map(
        ([pkg, isAllowed]) =>
          `  ${formatYamlMappingKey(pkg)}: ${String(isAllowed)}`,
      ),
    );
    fs.writeFileSync(workspacePath, `${nextLines.join('\n')}\n`, 'utf8');
    return desiredEntries.map(([pkg]) => pkg);
  }

  const existingKeys = new Set<string>();
  for (
    let index = section.headerIndex + 1;
    index < section.endIndex;
    index += 1
  ) {
    const trimmed = lines[index]?.trim() ?? '';
    if (trimmed === '' || trimmed.startsWith('#')) {
      continue;
    }
    const colonIndex = trimmed.indexOf(':');
    if (colonIndex <= 0) {
      continue;
    }
    const key = unquoteYamlScalar(trimmed.slice(0, colonIndex).trim());
    if (key.length > 0) {
      existingKeys.add(key);
    }
  }

  const missing = desiredEntries.filter(([pkg]) => !existingKeys.has(pkg));
  if (missing.length === 0) {
    return [];
  }

  const additions = missing.map(
    ([pkg, isAllowed]) =>
      `  ${formatYamlMappingKey(pkg)}: ${String(isAllowed)}`,
  );
  const nextLines = [
    ...lines.slice(0, section.endIndex),
    ...additions,
    ...lines.slice(section.endIndex),
  ];
  fs.writeFileSync(workspacePath, `${nextLines.join('\n')}\n`, 'utf8');
  return missing.map(([pkg]) => pkg);
}
