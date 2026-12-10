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
 * Validates an npm package specifier (name with optional `@version`) before passing it to `execFile`.
 * Rejects leading dashes, whitespace, and shell metacharacters.
 * @param specifier Candidate package specifier, such as `` `@famiglio/editorconfig` `` or `prettier@3.10.2`.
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
  const version = specifier.slice(versionSeparator + 1);
  return isValidPackageName(name) && isValidVersionRange(version);
}

/**
 * Builds the exact CLI argument list for installing devDependencies with `packageManager`.
 * @param packageManager Target package manager binary.
 * @param packages Non-empty list of validated package specifiers.
 * @returns Argument array suitable for `execFile`.
 */
export function buildDevInstallArgs(
  packageManager: PackageManager,
  packages: readonly string[],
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
      return ['add', '-D', ...packages];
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
      const args = buildDevInstallArgs(packageManager, packages);
      await execFileAsync(packageManager, args, path.resolve(repoRoot));
    },
  };
}
