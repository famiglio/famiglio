/**
 * @file Package manager detection and safe `execFile`-based devDependency installation.
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { isValidPackageName } from './fs-utils.js';
import {
  PACKAGE_MANAGERS,
  type PackageInstaller,
  type PackageManager,
} from './types.js';

const MAX_SPECIFIER_LENGTH = 256;
const MAX_INSTALL_OUTPUT_BYTES = 10 * 1024 * 1024;
const ALLOWED_VERSION_PUNCT = new Set(['-', '.', '^', '~', '+', '*', '_']);
const JS_SCRIPT_EXTENSIONS = ['.js', '.cjs', '.mjs'] as const;

/**
 * Options controlling devDependency install argument construction.
 */
export interface BuildDevInstallArgsOptions {
  /**
   * When true for `pnpm`, includes `-w` to install at a workspace root (MR-3).
   */
  readonly isWorkspaceRoot?: boolean;
}

/**
 * Resolved executable and argument list for `execFile(..., { shell: false })`.
 */
export interface PackageManagerInvocation {
  /**
   * Executable binary or Node.js runtime path passed to `execFile`.
   */
  readonly command: string;
  /**
   * Argument array passed to `execFile` without shell interpolation.
   */
  readonly args: readonly string[];
}

/**
 * Environment overrides for {@link resolvePackageManagerInvocation} (injectable for tests).
 */
export interface ResolveInvocationEnv {
  /**
   * Target OS platform (defaults to `process.platform`).
   */
  readonly platform?: NodeJS.Platform;
  /**
   * `PATH` string override.
   */
  readonly pathEnv?: string;
  /**
   * `npm_execpath` environment override.
   */
  readonly npmExecPath?: string;
  /**
   * Node.js executable path override (defaults to `process.execPath`).
   */
  readonly execPath?: string;
}

/**
 * Narrows a candidate string to a supported {@link PackageManager}.
 * @param value Candidate package manager name.
 * @returns Matching {@link PackageManager} or `undefined`.
 */
function toPackageManager(value: string): PackageManager | undefined {
  for (const pm of PACKAGE_MANAGERS) {
    if (pm === value) {
      return pm;
    }
  }
  return undefined;
}

/**
 * Extracts a supported package manager name from a `package.json` `packageManager` field.
 * @param repoRoot Repository root directory.
 * @returns Matched {@link PackageManager} or `undefined` when absent or unreadable.
 */
function readPackageManagerFromManifest(
  repoRoot: string,
): PackageManager | undefined {
  const manifestPath = path.resolve(repoRoot, 'package.json');
  if (!fs.existsSync(manifestPath)) {
    return undefined;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (error: unknown) {
    // Ignore malformed JSON here so lockfile fallback can still detect a package manager.
    if (error instanceof SyntaxError) {
      return undefined;
    }
    throw error;
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return undefined;
  }

  const field = (parsed as Record<string, unknown>)['packageManager'];
  if (typeof field !== 'string') {
    return undefined;
  }

  const trimmed = field.trim();
  const atIndex = trimmed.indexOf('@');
  const rawName = atIndex === -1 ? trimmed : trimmed.slice(0, atIndex);
  return toPackageManager(rawName.toLowerCase());
}

/**
 * Detects the repository's package manager from `package.json` (`packageManager` field)
 * or lockfiles, defaulting to `pnpm`.
 * @param repoRoot Repository root directory.
 * @returns The detected {@link PackageManager}.
 */
export function detectPackageManager(repoRoot: string): PackageManager {
  const fromManifest = readPackageManagerFromManifest(repoRoot);
  if (fromManifest !== undefined) {
    return fromManifest;
  }

  const resolvedRoot = path.resolve(repoRoot);
  if (fs.existsSync(path.join(resolvedRoot, 'pnpm-lock.yaml'))) {
    return 'pnpm';
  }
  if (fs.existsSync(path.join(resolvedRoot, 'yarn.lock'))) {
    return 'yarn';
  }
  if (
    fs.existsSync(path.join(resolvedRoot, 'bun.lock')) ||
    fs.existsSync(path.join(resolvedRoot, 'bun.lockb'))
  ) {
    return 'bun';
  }
  if (fs.existsSync(path.join(resolvedRoot, 'package-lock.json'))) {
    return 'npm';
  }

  return 'pnpm';
}

/**
 * Ensures `{repoRoot}/package.json` exists before installing packages.
 * @param repoRoot Repository root directory.
 */
export function assertPackageJsonExists(repoRoot: string): void {
  const manifestPath = path.resolve(repoRoot, 'package.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(
      `No package.json found in "${path.resolve(repoRoot)}". Initialize a Node.js package first (for example, "pnpm init").`,
    );
  }
}

/**
 * Strips an inline `#` comment from a YAML scalar line (outside quotes) in linear time.
 * @param raw Raw YAML line or value fragment.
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
 * Removes one pair of matching single or double quotes around a YAML scalar value.
 * @param value Trimmed scalar string.
 * @returns Unquoted string.
 */
function unquoteYamlScalar(value: string): string {
  return value.length >= 2 &&
    ((value.startsWith("'") && value.endsWith("'")) ||
      (value.startsWith('"') && value.endsWith('"')))
    ? value.slice(1, -1).trim()
    : value;
}

/**
 * Checks whether `{repoRoot}/pnpm-workspace.yaml` declares a non-empty `packages` list,
 * meaning `pnpm add -D` at the root requires `-w` (MR-3).
 * @param repoRoot Repository root directory.
 * @returns True when `pnpm-workspace.yaml` defines workspace packages.
 */
export function isPnpmWorkspaceRoot(repoRoot: string): boolean {
  const workspacePath = path.resolve(repoRoot, 'pnpm-workspace.yaml');
  if (!fs.existsSync(workspacePath)) {
    return false;
  }

  const lines = fs.readFileSync(workspacePath, 'utf8').split(/\r?\n/u);
  let isInPackagesSection = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) {
      continue;
    }

    const isIndented = line.startsWith(' ') || line.startsWith('\t');
    if (!isIndented) {
      if (trimmed.startsWith('packages:')) {
        const inlineValue = stripYamlComment(trimmed.slice('packages:'.length));
        if (inlineValue.startsWith('[') && inlineValue.endsWith(']')) {
          return inlineValue.slice(1, -1).trim().length > 0;
        }
        isInPackagesSection = true;
        continue;
      }
      isInPackagesSection = false;
      continue;
    }

    if (!isInPackagesSection || !trimmed.startsWith('-')) {
      continue;
    }

    const item = stripYamlComment(trimmed.slice(1));
    if (item.length > 0) {
      return true;
    }
  }

  return false;
}

/**
 * Checks whether the repository uses Yarn Plug'n'Play without a `node_modules` directory.
 * @param repoRoot Repository root directory.
 * @returns True when Yarn PnP files or `.yarnrc.yml` `nodeLinker: pnp` are detected without `node_modules`.
 */
export function isYarnPnpRepository(repoRoot: string): boolean {
  const resolvedRoot = path.resolve(repoRoot);
  if (fs.existsSync(path.join(resolvedRoot, 'node_modules'))) {
    return false;
  }

  if (
    fs.existsSync(path.join(resolvedRoot, '.pnp.cjs')) ||
    fs.existsSync(path.join(resolvedRoot, '.pnp.mjs'))
  ) {
    return true;
  }

  const yarnrcPath = path.join(resolvedRoot, '.yarnrc.yml');
  if (!fs.existsSync(yarnrcPath)) {
    return false;
  }

  const lines = fs.readFileSync(yarnrcPath, 'utf8').split(/\r?\n/u);
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) {
      continue;
    }
    const isIndented = line.startsWith(' ') || line.startsWith('\t');
    if (isIndented || !trimmed.startsWith('nodeLinker:')) {
      continue;
    }
    const value = unquoteYamlScalar(
      stripYamlComment(trimmed.slice('nodeLinker:'.length)),
    ).toLowerCase();
    return value === 'pnp';
  }

  return false;
}

/**
 * Verifies the selected package manager creates a `node_modules` layout before installing
 * packages whose files must be copied into the repository.
 * @param repoRoot Repository root directory.
 * @param packageManager Detected package manager.
 */
export function assertNodeModulesLayoutSupported(
  repoRoot: string,
  packageManager: PackageManager,
): void {
  if (packageManager === 'yarn' && isYarnPnpRepository(repoRoot)) {
    throw new Error(
      'Yarn Plug\'n\'Play (PnP) without a node_modules directory is not supported by famiglio configure. Set "nodeLinker: node-modules" in .yarnrc.yml and re-run, or copy the configuration files manually.',
    );
  }
}

/**
 * Validates that a package version range / tag contains only safe characters.
 * @param range Candidate version range or dist-tag.
 * @returns True when the version string is safe to pass as a CLI argument.
 */
function isValidVersionRange(range: string): boolean {
  if (range.length === 0) {
    return false;
  }
  for (const char of range) {
    const code = char.codePointAt(0);
    if (code === undefined) {
      return false;
    }
    const isAlphaNum =
      (code >= 48 && code <= 57) ||
      (code >= 65 && code <= 90) ||
      (code >= 97 && code <= 122);

    if (!isAlphaNum && !ALLOWED_VERSION_PUNCT.has(char)) {
      return false;
    }
  }
  return true;
}

/**
 * Validates a plain package target (`name` or `name@versionRange`, without `npm:` prefix).
 * @param target Candidate package target string.
 * @returns True when the package name and optional version range are valid.
 */
function isValidPlainPackageTarget(target: string): boolean {
  if (
    target.length === 0 ||
    target.length > MAX_SPECIFIER_LENGTH ||
    target.startsWith('-')
  ) {
    return false;
  }

  const versionSeparator = target.startsWith('@')
    ? target.indexOf('@', 1)
    : target.indexOf('@');

  if (versionSeparator === -1) {
    return isValidPackageName(target);
  }

  const name = target.slice(0, versionSeparator);
  const version = target.slice(versionSeparator + 1);
  return isValidPackageName(name) && isValidVersionRange(version);
}

/**
 * Validates an npm package specifier (name with optional `@version` or `@npm:<target>` alias)
 * before passing it to `execFile`. Rejects leading dashes, whitespace, and shell metacharacters.
 * @param specifier Candidate package specifier, such as `` `@famiglio/editorconfig` ``,
 * `prettier@3.10.2`, or `` `@typescript/native@npm:typescript@7.1.0-beta` ``.
 * @returns True when the specifier is safe.
 */
export function isValidPackageSpecifier(specifier: string): boolean {
  if (
    specifier.length === 0 ||
    specifier.length > MAX_SPECIFIER_LENGTH ||
    specifier.startsWith('-')
  ) {
    return false;
  }

  const versionSeparator = specifier.startsWith('@')
    ? specifier.indexOf('@', 1)
    : specifier.indexOf('@');

  if (versionSeparator === -1) {
    return isValidPackageName(specifier);
  }

  const name = specifier.slice(0, versionSeparator);
  if (!isValidPackageName(name)) {
    return false;
  }

  const version = specifier.slice(versionSeparator + 1);
  if (version.startsWith('npm:')) {
    const aliasTarget = version.slice('npm:'.length);
    return (
      !aliasTarget.startsWith('npm:') && isValidPlainPackageTarget(aliasTarget)
    );
  }

  return isValidVersionRange(version);
}

/**
 * Builds the exact CLI argument list for installing devDependencies with `packageManager`.
 * @param packageManager Target package manager binary.
 * @param packages Non-empty list of validated package specifiers.
 * @param options Optional flags such as `isWorkspaceRoot` for pnpm monorepos.
 * @returns Argument array suitable for `execFile`.
 */
export function buildDevInstallArgs(
  packageManager: PackageManager,
  packages: readonly string[],
  options?: BuildDevInstallArgsOptions,
): readonly string[] {
  if (packages.length === 0) {
    throw new Error('At least one package must be specified to install.');
  }

  for (const pkg of packages) {
    if (!isValidPackageSpecifier(pkg)) {
      throw new Error(`Invalid package specifier "${pkg}".`);
    }
  }

  switch (packageManager) {
    case 'pnpm': {
      return options?.isWorkspaceRoot === true
        ? ['add', '-D', '-w', ...packages]
        : ['add', '-D', ...packages];
    }
    case 'npm': {
      return ['install', '--save-dev', ...packages];
    }
    case 'yarn': {
      return ['add', '--dev', ...packages];
    }
    case 'bun': {
      return ['add', '-d', ...packages];
    }
  }
}

/**
 * Checks whether a path ends with a JavaScript module extension (`.js`, `.cjs`, `.mjs`).
 * @param filePath Candidate file path.
 * @returns True when `filePath` has a JS extension.
 */
function hasJsExtension(filePath: string): boolean {
  const lower = filePath.toLowerCase();
  return JS_SCRIPT_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

const SHIM_PATH_DELIMITERS = new Set(['"', "'", '\r', '\n', ' ', '\t']);

/**
 * Scans `content` for the end index of a path token starting at `startIndex`.
 * @param content Full `.cmd` shim content.
 * @param startIndex Index immediately following a `%dp0%` marker.
 * @returns Exclusive end index of the relative script path.
 */
function findShimTokenEnd(content: string, startIndex: number): number {
  let cursor = startIndex;
  while (cursor < content.length) {
    const char = content[cursor];
    if (char === undefined || SHIM_PATH_DELIMITERS.has(char)) {
      return cursor;
    }
    cursor += 1;
  }
  return cursor;
}

/**
 * Searches a `.cmd` shim for a JavaScript entry referenced with a single `%dp0%` marker variant.
 * @param content Original `.cmd` shim text.
 * @param lower Lowercase `.cmd` shim text.
 * @param shimDir Directory containing the `.cmd` shim.
 * @param marker Lowercase marker prefix (such as `%dp0%\\`).
 * @returns Resolved existing JS entry point, or `undefined`.
 */
function findJsEntryForMarker(
  content: string,
  lower: string,
  shimDir: string,
  marker: string,
): string | undefined {
  let searchStart = 0;
  while (searchStart < lower.length) {
    const markerIndex = lower.indexOf(marker, searchStart);
    if (markerIndex === -1) {
      return undefined;
    }

    const relStart = markerIndex + marker.length;
    const relEnd = findShimTokenEnd(content, relStart);
    const relRaw = content.slice(relStart, relEnd);

    if (hasJsExtension(relRaw)) {
      const normalizedRel = relRaw.split('\\').join(path.sep);
      const candidate = path.resolve(shimDir, normalizedRel);
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }

    searchStart = relEnd + 1;
  }

  return undefined;
}

/**
 * Extracts the target JavaScript entry point from a Windows `.cmd` package-manager shim
 * (for example, `"%dp0%\node_modules\pnpm\bin\pnpm.cjs"`).
 * @param shimPath Absolute path to the `.cmd` shim file.
 * @returns Absolute path to the resolved JS script, or `undefined` if not found.
 */
function extractJsEntryFromCmdShim(shimPath: string): string | undefined {
  const content = fs.readFileSync(shimPath, 'utf8');
  const lower = content.toLowerCase();
  const shimDir = path.dirname(shimPath);
  const markers = ['%dp0%\\', '%~dp0\\', '%dp0%/', '%~dp0/'];

  for (const marker of markers) {
    const match = findJsEntryForMarker(content, lower, shimDir, marker);
    if (match !== undefined) {
      return match;
    }
  }

  return undefined;
}

/**
 * Resolves a safe `execFile` invocation for `packageManager` across POSIX and Windows
 * without enabling `shell: true` (IV-7, IV-8). On Windows, resolves `npm_execpath`,
 * `<pm>.exe`, or the underlying JS entry point referenced by a `<pm>.cmd` shim.
 * @param packageManager Selected package manager name.
 * @param args Validated package-manager argument array.
 * @param env Optional platform and environment overrides for testing.
 * @returns Executable and argument array suitable for `execFile(..., { shell: false })`.
 */
export function resolvePackageManagerInvocation(
  packageManager: PackageManager,
  args: readonly string[],
  env?: ResolveInvocationEnv,
): PackageManagerInvocation {
  const platform = env?.platform ?? process.platform;
  if (platform !== 'win32') {
    return { command: packageManager, args };
  }

  const execPath = env?.execPath ?? process.execPath;
  const npmExecPath = env?.npmExecPath ?? process.env['npm_execpath'];
  if (
    npmExecPath !== undefined &&
    npmExecPath !== '' &&
    hasJsExtension(npmExecPath) &&
    path.basename(npmExecPath).toLowerCase().includes(packageManager) &&
    fs.existsSync(npmExecPath)
  ) {
    return { command: execPath, args: [npmExecPath, ...args] };
  }

  const rawPath =
    env?.pathEnv ?? process.env['PATH'] ?? process.env['Path'] ?? '';
  const pathDirs = rawPath
    .split(';')
    .map((entry) => entry.trim().replaceAll('"', ''))
    .filter((entry) => entry.length > 0);

  for (const dir of pathDirs) {
    const exeCandidate = path.join(dir, `${packageManager}.exe`);
    if (fs.existsSync(exeCandidate)) {
      return { command: exeCandidate, args };
    }
  }

  for (const dir of pathDirs) {
    const cmdCandidate = path.join(dir, `${packageManager}.cmd`);
    if (!fs.existsSync(cmdCandidate)) {
      continue;
    }
    const jsEntry = extractJsEntryFromCmdShim(cmdCandidate);
    if (jsEntry !== undefined) {
      return { command: execPath, args: [jsEntry, ...args] };
    }
  }

  throw new Error(
    `Could not locate a direct executable or JavaScript entry point for "${packageManager}" on Windows without invoking a shell.`,
  );
}

/**
 * Runs a command safely using `execFile` with `shell: false` (IV-7, IV-8).
 * @param binary Executable name.
 * @param args Argument array.
 * @param cwd Working directory.
 */
function execFileAsync(
  binary: string,
  args: readonly string[],
  cwd: string,
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    execFile(
      binary,
      [...args],
      {
        cwd,
        shell: false,
        maxBuffer: MAX_INSTALL_OUTPUT_BYTES,
      },
      (error, _stdout, stderr) => {
        if (error === null) {
          resolve();
          return;
        }
        const detail = stderr.trim();
        const suffix = detail === '' ? '' : `: ${detail}`;
        reject(
          new Error(`Failed to run "${binary} ${args.join(' ')}"${suffix}`, {
            cause: error,
          }),
        );
      },
    );
  });
}

/**
 * Creates the default {@link PackageInstaller} backed by `node:child_process` `execFile`.
 * @returns A {@link PackageInstaller} instance.
 */
export function createPackageInstaller(): PackageInstaller {
  return {
    installDevDependencies: async (
      repoRoot: string,
      packageManager: PackageManager,
      packages: readonly string[],
    ): Promise<void> => {
      const isWorkspaceRoot =
        packageManager === 'pnpm' && isPnpmWorkspaceRoot(repoRoot);
      const args = buildDevInstallArgs(packageManager, packages, {
        isWorkspaceRoot,
      });
      const invocation = resolvePackageManagerInvocation(packageManager, args);
      await execFileAsync(
        invocation.command,
        invocation.args,
        path.resolve(repoRoot),
      );
    },
  };
}
