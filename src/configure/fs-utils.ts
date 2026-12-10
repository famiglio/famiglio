/**
 * @file Repo-bounded file-system helpers for reading installed package files
 * and writing managed configuration files safely.
 */

import fs from 'node:fs';
import path from 'node:path';

import type { ConfigureContext } from './types.js';

/**
 * Outcome of writing a single managed file into the repository.
 */
export type WriteManagedFileStatus = 'written' | 'skipped' | 'cancelled';

const MAX_PACKAGE_NAME_LENGTH = 214;
const ALLOWED_PACKAGE_PUNCT = new Set(['-', '.', '_', '~']);
const FORBIDDEN_FIRST_CHARS = new Set(['.', '_']);

/**
 * Checks whether `targetPath` is equal to or contained within `parentDir`.
 * @param parentDir Trusted root directory (absolute).
 * @param targetPath Candidate path (absolute).
 * @returns True when `targetPath` does not escape `parentDir`.
 */
function isPathInside(parentDir: string, targetPath: string): boolean {
  const relative = path.relative(parentDir, targetPath);
  return (
    relative === '' ||
    (!relative.startsWith('..') && !path.isAbsolute(relative))
  );
}

/**
 * Checks whether a single npm package name segment (scope or name) is valid.
 * Uses linear character inspection to avoid backtracking regexes.
 * @param segment Candidate segment string.
 * @returns True when the segment contains only safe npm identifier characters.
 */
function isValidPackageSegment(segment: string): boolean {
  if (segment === '.' || segment === '..' || segment.length === 0) {
    return false;
  }

  const firstChar = segment[0];
  if (firstChar === undefined || FORBIDDEN_FIRST_CHARS.has(firstChar)) {
    return false;
  }

  for (const char of segment) {
    const code = char.codePointAt(0);
    if (code === undefined) {
      return false;
    }

    const isLower = code >= 97 && code <= 122;
    const isDigit = code >= 48 && code <= 57;
    if (!isLower && !isDigit && !ALLOWED_PACKAGE_PUNCT.has(char)) {
      return false;
    }
  }

  return true;
}

/**
 * Validates an npm package name (scoped or unscoped) in linear time.
 * @param packageName Candidate npm package name.
 * @returns True when `packageName` is a valid package name without traversal.
 */
export function isValidPackageName(packageName: string): boolean {
  if (
    packageName.length === 0 ||
    packageName.length > MAX_PACKAGE_NAME_LENGTH
  ) {
    return false;
  }

  if (packageName.startsWith('@')) {
    const slashIndex = packageName.indexOf('/');
    if (slashIndex <= 1 || slashIndex !== packageName.lastIndexOf('/')) {
      return false;
    }
    const scope = packageName.slice(1, slashIndex);
    const name = packageName.slice(slashIndex + 1);
    return isValidPackageSegment(scope) && isValidPackageSegment(name);
  }

  return !packageName.includes('/') && isValidPackageSegment(packageName);
}

/**
 * Validates a relative POSIX file path against absolute paths, null bytes, and `..` traversal.
 * @param relativePath Candidate relative path.
 * @param label Human-readable label used in error messages.
 */
function assertSafeRelativePath(relativePath: string, label: string): void {
  if (
    relativePath.length === 0 ||
    relativePath.includes('\0') ||
    path.isAbsolute(relativePath) ||
    relativePath.startsWith('/') ||
    relativePath.startsWith('\\')
  ) {
    throw new Error(`${label} "${relativePath}" must be a safe relative path.`);
  }

  const segments = relativePath.split(/[\\/]/u);
  for (const segment of segments) {
    if (segment === '..' || segment === '') {
      throw new Error(
        `${label} "${relativePath}" must not contain empty or parent traversal segments.`,
      );
    }
  }
}

/**
 * Returns `fs.lstatSync` metadata when a path entry exists (including dangling symlinks),
 * or `undefined` when the entry does not exist (`ENOENT`).
 * @param filePath Absolute path to inspect without following symlinks.
 * @returns `fs.Stats` for the entry or `undefined` when absent.
 */
function lstatIfExists(filePath: string): fs.Stats | undefined {
  try {
    return fs.lstatSync(filePath);
  } catch (error: unknown) {
    // Missing intermediate directories or leaf files are expected before creation.
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return undefined;
    }
    throw error;
  }
}

/**
 * Resolves a repository-relative path and enforces strict containment within `repoRoot` (IV-6).
 * Rejects absolute paths, parent traversal (`..`), and any symbolic links (including dangling
 * leaf symlinks) along or at the target path beneath `repoRoot`.
 * @param repoRoot Trusted repository root directory.
 * @param relativePath Relative target path inside the repository.
 * @returns Absolute resolved path guaranteed to stay within `repoRoot`.
 */
export function resolveRepoFile(
  repoRoot: string,
  relativePath: string,
): string {
  assertSafeRelativePath(relativePath, 'Target path');

  const resolvedRoot = path.resolve(repoRoot);
  const resolvedTarget = path.resolve(resolvedRoot, relativePath);

  if (
    resolvedTarget === resolvedRoot ||
    !isPathInside(resolvedRoot, resolvedTarget)
  ) {
    throw new Error(
      `Target path "${relativePath}" escapes the repository root.`,
    );
  }

  if (fs.existsSync(resolvedRoot)) {
    const realRoot = fs.realpathSync(resolvedRoot);
    const segments = relativePath.split(/[\\/]/u);
    let current = realRoot;

    for (const segment of segments) {
      current = path.join(current, segment);
      const stats = lstatIfExists(current);
      if (stats === undefined) {
        break;
      }
      if (stats.isSymbolicLink()) {
        throw new Error(
          `Target path "${relativePath}" resolves through a symlink, which is not allowed.`,
        );
      }
    }

    if (!isPathInside(realRoot, current)) {
      throw new Error(
        `Target path "${relativePath}" resolves outside the repository root.`,
      );
    }
  }

  return resolvedTarget;
}

/**
 * Reads a UTF-8 file shipped inside an installed package in `{repoRoot}/node_modules`.
 * Validates both package name and file path and verifies symlink targets stay inside `node_modules`.
 * @param repoRoot Trusted repository root directory.
 * @param packageName Installed npm package name (for example `` `@famiglio/editorconfig` ``).
 * @param relativeFilePath File path relative to the package root.
 * @returns UTF-8 contents of the installed package file.
 */
export function readInstalledPackageFile(
  repoRoot: string,
  packageName: string,
  relativeFilePath: string,
): string {
  if (!isValidPackageName(packageName)) {
    throw new Error(`Invalid package name "${packageName}".`);
  }
  assertSafeRelativePath(relativeFilePath, 'Package file path');

  const nodeModulesDir = path.resolve(repoRoot, 'node_modules');
  if (!fs.existsSync(nodeModulesDir)) {
    throw new Error(
      `Directory "node_modules" was not found in "${path.resolve(repoRoot)}". Install "${packageName}" first.`,
    );
  }

  const candidatePath = path.resolve(
    nodeModulesDir,
    packageName,
    relativeFilePath,
  );
  if (!isPathInside(nodeModulesDir, candidatePath)) {
    throw new Error(
      `Package file "${relativeFilePath}" escapes "${nodeModulesDir}".`,
    );
  }

  if (!fs.existsSync(candidatePath)) {
    throw new Error(
      `Expected file "${relativeFilePath}" inside installed package "${packageName}" was not found.`,
    );
  }

  const realNodeModules = fs.realpathSync(nodeModulesDir);
  const realCandidate = fs.realpathSync(candidatePath);
  if (!isPathInside(realNodeModules, realCandidate)) {
    throw new Error(
      `Package file "${packageName}/${relativeFilePath}" resolves outside "${nodeModulesDir}".`,
    );
  }

  return fs.readFileSync(realCandidate, 'utf8');
}

/**
 * Writes a managed configuration file inside the repository, handling overwrite confirmation
 * when the file already exists and `--force` is not enabled.
 * @param ctx Active configure execution context.
 * @param relativePath Repository-relative POSIX path to write.
 * @param content UTF-8 file content.
 * @returns Whether the file was written, skipped, or the prompt was cancelled.
 */
export async function writeManagedFile(
  ctx: ConfigureContext,
  relativePath: string,
  content: string,
): Promise<WriteManagedFileStatus> {
  const targetPath = resolveRepoFile(ctx.repoRoot, relativePath);

  if (fs.existsSync(targetPath) && !ctx.force) {
    if (!ctx.canPrompt) {
      return 'skipped';
    }

    const overwrite = await ctx.promptAdapter.confirm(
      `Overwrite existing ${relativePath}?`,
      false,
    );
    if (overwrite === undefined) {
      return 'cancelled';
    }
    if (!overwrite) {
      return 'skipped';
    }
  }

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, 'utf8');
  return 'written';
}
