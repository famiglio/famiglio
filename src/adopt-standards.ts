/**
 * @file Resolves target paths safely within a repository and writes adopted
 * Famiglio standards, `README.md`, and `AGENTS.md` with AG-3, AG-7, and AG-8 parity.
 */

import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

import { DEFAULT_REDE_REPOSITORY } from './rede-client.js';

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const ALWAYS_START = '<!-- famiglio:always:start -->';
const ALWAYS_END = '<!-- famiglio:always:end -->';
const LIST_START = '<!-- famiglio:standards:start -->';
const LIST_END = '<!-- famiglio:standards:end -->';
const MUST_REQUIREMENT = /^- \*\*[A-Z][A-Z0-9]*-\d+\*\* \(must(?: not)?\)/;
const VERSION_TOKEN = /^[0-9][0-9A-Za-z.+-]*$/;

/**
 * Extracted metadata and `must`/`must not` requirements for an adopted standard.
 */
export interface AdoptedStandardMetadata {
  /**
  Standard identifier.
  */
  readonly id: string;
  /**
  Standard title from frontmatter.
  */
  readonly title: string;
  /**
  One-line summary from frontmatter.
  */
  readonly summary: string;
  /**
  List of `must` and `must not` requirement bullets for `AGENTS.md`.
  */
  readonly always: readonly string[];
}

/**
 * Options for writing adopted standards into a target repository.
 */
export interface ApplyAdoptedStandardsOptions {
  /**
  Absolute repository root directory.
  */
  readonly repoRoot: string;
  /**
  Absolute target standards directory (must stay inside {@link repoRoot}).
  */
  readonly standardsDir: string;
  /**
  Release version without the leading `v`, such as `0.10.0`.
  */
  readonly version: string;
  /**
  Map of newly downloaded standard IDs to their raw Markdown contents.
  */
  readonly downloadedFiles: ReadonlyMap<string, string>;
  /**
  GitHub `owner/repo` slug used when rewriting links (defaults to `famiglio/rede`).
  */
  readonly repository?: string;
  /**
  Relative path to the root agents file (defaults to `AGENTS.md`).
  */
  readonly agentsFile?: string;
}

/**
 * Result returned after writing adopted standards and updating index files.
 */
export interface AdoptStandardsSummary {
  /**
  Release tag used, such as `v0.10.0`.
  */
  readonly tag: string;
  /**
  Release version without the leading `v`, such as `0.10.0`.
  */
  readonly version: string;
  /**
  Absolute path of the standards directory.
  */
  readonly standardsDir: string;
  /**
  Repository-relative paths written during adoption.
  */
  readonly writtenFiles: readonly string[];
  /**
  Sorted identifiers of all adopted standards now present in {@link standardsDir}.
  */
  readonly adoptedIds: readonly string[];
}

/**
 * Resolves the Git repository root from `cwd`, falling back to `cwd` outside a Git repo.
 * @param cwd Starting working directory (defaults to `process.cwd()`).
 * @returns Absolute path of the repository root.
 */
export function resolveRepoRoot(cwd: string = process.cwd()): string {
  const resolvedCwd = path.resolve(cwd);
  try {
    const output = execFileSync('git', ['rev-parse', '--show-toplevel'], {
      cwd: resolvedCwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
    if (output !== '') {
      return path.resolve(output);
    }
  } catch (error: unknown) {
    // Missing Git executable or a folder outside a Git repository falls back to cwd.
    if (
      error instanceof Error &&
      (('code' in error && error.code === 'ENOENT') ||
        ('status' in error && typeof error.status === 'number'))
    ) {
      return resolvedCwd;
    }
    throw error;
  }
  return resolvedCwd;
}

/**
 * Converts a path to POSIX separators relative to `repoRoot`.
 * @param repoRoot Repository root directory.
 * @param absolutePath Absolute path inside `repoRoot`.
 * @returns Normalized POSIX relative path (never empty; `.` for root).
 */
function toRepoPosixPath(repoRoot: string, absolutePath: string): string {
  const relative = path.relative(repoRoot, absolutePath);
  const normalized = relative.split(path.sep).join(path.posix.sep);
  return normalized === '' ? '.' : normalized;
}

/**
 * Resolves the target standards directory and rejects paths outside `repoRoot` (IV-6).
 * @param repoRoot Repository root directory.
 * @param dirOption Optional `--dir` path override (defaults to `{repoRoot}/docs/standards`).
 * @param cwd Current working directory used to resolve relative `--dir` values.
 * @returns Validated absolute path inside `repoRoot`.
 */
export function resolveStandardsDir(
  repoRoot: string,
  dirOption?: string,
  cwd: string = repoRoot,
): string {
  const normalizedRoot = path.resolve(repoRoot);
  if (dirOption === undefined) {
    return path.join(normalizedRoot, 'docs', 'standards');
  }

  const trimmed = dirOption.trim();
  if (trimmed === '') {
    throw new Error('The --dir option must be a non-empty path.');
  }

  const resolved = path.resolve(cwd, trimmed);
  const relative = path.relative(normalizedRoot, resolved);
  if (
    relative === '..' ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    throw new Error(
      `Target directory "${dirOption}" resolves outside the repository root "${normalizedRoot}".`,
    );
  }

  return resolved;
}

/**
 * Lists the IDs of standards already adopted inside `standardsDir`.
 * @param standardsDir Target standards directory.
 * @returns Sorted array of installed standard IDs (excluding `README.md` and `*.local.md`).
 */
export function listInstalledStandardIds(standardsDir: string): string[] {
  return existsSync(standardsDir)
    ? readdirSync(standardsDir)
        .filter(
          (entry) =>
            entry.endsWith('.md') &&
            !entry.endsWith('.local.md') &&
            entry !== 'README.md',
        )
        .map((entry) => path.basename(entry, '.md'))
        .toSorted((left, right) => left.localeCompare(right))
    : [];
}

/**
 * Rewrites a single Markdown link target toward the rede release when it is not adopted locally.
 * @param link Full Markdown link text.
 * @param label Link label text.
 * @param target Raw link target.
 * @param adoptedIds Set of all adopted standard IDs.
 * @param releaseBaseUrl Base GitHub blob URL for the rede release tag.
 * @returns The rewritten or original Markdown link.
 */
function rewriteSingleLink(
  link: string,
  label: string,
  target: string,
  adoptedIds: ReadonlySet<string>,
  releaseBaseUrl: string,
): string {
  if (/^(?:[a-z]+:|#)/i.test(target)) {
    return link;
  }
  const [file = '', anchor] = target.split('#', 2);
  const resolved = path.posix.normalize(path.posix.join('standards', file));
  const id = /^standards\/([a-z0-9-]+)\.md$/.exec(resolved)?.[1];
  if (id !== undefined && adoptedIds.has(id)) {
    return link;
  }
  const hash = anchor === undefined ? '' : `#${anchor}`;
  return `[${label}](${releaseBaseUrl}/${resolved}${hash})`;
}

const ASCII_WHITESPACE = new Set([' ', '\t', '\n', '\r']);

/**
 * Checks whether a single character is ASCII whitespace.
 * @param char Single character string.
 * @returns True if the character is space, tab, carriage return, or newline.
 */
function isAsciiWhitespace(char: string): boolean {
  return ASCII_WHITESPACE.has(char);
}

/**
 * Finds the end index of a closing backtick run of exact length `tickLen` starting at or after `fromIndex`.
 * @param text Prose block text.
 * @param fromIndex Index immediately after the opening backtick run.
 * @param tickLen Length of the opening backtick run.
 * @returns End index immediately after the closing backtick run, or `-1` if unclosed.
 */
function findClosingBackticks(
  text: string,
  fromIndex: number,
  tickLen: number,
): number {
  let cursor = fromIndex;
  while (cursor < text.length) {
    const pos = text.indexOf('`', cursor);
    if (pos === -1) {
      return -1;
    }
    let end = pos + 1;
    while (end < text.length && text[end] === '`') {
      end += 1;
    }
    if (end - pos === tickLen) {
      return end;
    }
    cursor = end;
  }
  return -1;
}

/**
 * Attempts to parse a Markdown link `[label](target)` starting at `startIndex` in linear time.
 * @param text Input text.
 * @param startIndex Index of the opening `[`.
 * @returns Parsed link slice metadata, or `undefined` plus a safe next scan index when not a link.
 */
function scanMarkdownLinkAt(
  text: string,
  startIndex: number,
):
  | {
      readonly matched: true;
      readonly label: string;
      readonly target: string;
      readonly endIndex: number;
    }
  | {
      readonly matched: false;
      readonly nextIndex: number;
    } {
  let closeBracket = startIndex + 1;
  while (
    closeBracket < text.length &&
    text[closeBracket] !== ']' &&
    text[closeBracket] !== '[' &&
    text[closeBracket] !== '\n'
  ) {
    closeBracket += 1;
  }

  if (
    closeBracket >= text.length ||
    text[closeBracket] !== ']' ||
    text[closeBracket + 1] !== '('
  ) {
    return {
      matched: false,
      nextIndex: Math.max(closeBracket, startIndex + 1),
    };
  }

  let closeParen = closeBracket + 2;
  while (
    closeParen < text.length &&
    text[closeParen] !== ')' &&
    text[closeParen] !== '(' &&
    text[closeParen] !== '[' &&
    !isAsciiWhitespace(text[closeParen] ?? '')
  ) {
    closeParen += 1;
  }

  if (
    closeParen < text.length &&
    text[closeParen] === ')' &&
    closeParen > closeBracket + 2
  ) {
    return {
      matched: true,
      label: text.slice(startIndex + 1, closeBracket),
      target: text.slice(closeBracket + 2, closeParen),
      endIndex: closeParen + 1,
    };
  }

  return { matched: false, nextIndex: closeParen };
}

/**
 * Rewrites Markdown links in a prose block while preserving inline code spans in linear time.
 * @param text Prose text outside fenced code blocks.
 * @param adoptedIds Set of all adopted standard IDs.
 * @param releaseBaseUrl Base GitHub blob URL for the rede release tag.
 * @returns Prose text with rewritten links.
 */
function rewriteProseLinks(
  text: string,
  adoptedIds: ReadonlySet<string>,
  releaseBaseUrl: string,
): string {
  const output: string[] = [];
  const unclosedTickLengths = new Set<number>();
  let index = 0;

  while (index < text.length) {
    const ch = text[index];

    if (ch === '`') {
      let runEnd = index + 1;
      while (runEnd < text.length && text[runEnd] === '`') {
        runEnd += 1;
      }
      const tickLen = runEnd - index;
      if (unclosedTickLengths.has(tickLen)) {
        output.push(text.slice(index, runEnd));
        index = runEnd;
        continue;
      }
      const closeEnd = findClosingBackticks(text, runEnd, tickLen);
      if (closeEnd === -1) {
        unclosedTickLengths.add(tickLen);
        output.push(text.slice(index, runEnd));
        index = runEnd;
      } else {
        output.push(text.slice(index, closeEnd));
        index = closeEnd;
      }
      continue;
    }

    if (ch === '[') {
      const scan = scanMarkdownLinkAt(text, index);
      if (scan.matched) {
        const rawLink = text.slice(index, scan.endIndex);
        output.push(
          rewriteSingleLink(
            rawLink,
            scan.label,
            scan.target,
            adoptedIds,
            releaseBaseUrl,
          ),
        );
        index = scan.endIndex;
      } else {
        output.push(text.slice(index, scan.nextIndex));
        index = scan.nextIndex;
      }
      continue;
    }

    output.push(ch ?? '');
    index += 1;
  }

  return output.join('');
}

/**
 * Replaces Markdown links `[label](target)` with `label` in linear time.
 * @param text Requirement text.
 * @returns Text with Markdown links unwrapped to their labels.
 */
function stripMarkdownLinks(text: string): string {
  const output: string[] = [];
  let index = 0;

  while (index < text.length) {
    if (text[index] === '[') {
      const scan = scanMarkdownLinkAt(text, index);
      if (scan.matched) {
        output.push(scan.label);
        index = scan.endIndex;
        continue;
      }
      output.push(text.slice(index, scan.nextIndex));
      index = scan.nextIndex;
      continue;
    }

    output.push(text[index] ?? '');
    index += 1;
  }

  return output.join('');
}

/**
 * Rewrites relative Markdown links outside fenced and inline code blocks (AG-7).
 * @param markdown Raw standard Markdown contents.
 * @param adoptedIds Set of all adopted standard IDs.
 * @param releaseBaseUrl Base GitHub blob URL for the rede release tag.
 * @returns Markdown with non-adopted relative links pointed to the release tag.
 */
export function rewriteStandardLinks(
  markdown: string,
  adoptedIds: ReadonlySet<string>,
  releaseBaseUrl: string,
): string {
  const parts: string[] = [];
  let prose: string[] = [];
  let fence: string | undefined;

  const flush = (): void => {
    if (prose.length === 0) {
      return;
    }
    parts.push(rewriteProseLinks(prose.join('\n'), adoptedIds, releaseBaseUrl));
    prose = [];
  };

  for (const line of markdown.split(/\r?\n/)) {
    const marker = FENCE.exec(line)?.[1];
    if (fence === undefined) {
      if (marker === undefined) {
        prose.push(line);
        continue;
      }
      flush();
      fence = marker;
    } else if (
      marker?.startsWith(fence[0] ?? '') === true &&
      marker.length >= fence.length &&
      line.trim() === marker
    ) {
      fence = undefined;
    }
    parts.push(line);
  }
  flush();

  return parts.join('\n');
}

/**
 * Extracts title, summary, and `must`/`must not` requirements from a standard Markdown file.
 * @param id Standard identifier.
 * @param markdown Standard Markdown contents.
 * @returns Parsed {@link AdoptedStandardMetadata}.
 */
export function extractAdoptedMetadata(
  id: string,
  markdown: string,
): AdoptedStandardMetadata {
  const readFrontmatterField = (name: string): string =>
    new RegExp(`^${name}: (.+)$`, 'm').exec(markdown)?.[1]?.trim() ?? id;

  const always: string[] = [];
  let current: string | undefined;
  let isInRequirements = false;
  let isInCode = false;

  const finishCurrent = (): void => {
    if (current !== undefined) {
      always.push(current);
    }
    current = undefined;
  };

  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*(?:`{3,}|~{3,})/.test(line)) {
      isInCode = !isInCode;
      finishCurrent();
    } else if (isInCode) {
      // Requirement-like bullets inside fenced code blocks are examples.
    } else if (line.startsWith('## ')) {
      finishCurrent();
      isInRequirements = line.slice(3).trim() === 'Requirements';
    } else if (isInRequirements && MUST_REQUIREMENT.test(line)) {
      finishCurrent();
      current = line;
    } else if (current !== undefined && /^\s+\S/.test(line)) {
      current += ` ${line.trim()}`;
    } else {
      finishCurrent();
    }
  }
  finishCurrent();

  return {
    id,
    title: readFrontmatterField('title'),
    summary: readFrontmatterField('summary'),
    always: always.map((item) => stripMarkdownLinks(item)),
  };
}

/**
 * Replaces text between HTML comment markers, appending a headed block when missing.
 * @param text Existing file text (or empty string if new).
 * @param start Start marker comment.
 * @param end End marker comment.
 * @param body New content placed between the markers.
 * @param heading Markdown heading inserted when markers are absent.
 * @returns Updated file text.
 */
export function replaceBetweenMarkers(
  text: string,
  start: string,
  end: string,
  body: string,
  heading: string,
): string {
  const block = `${start}\n\n${body}\n\n${end}`;
  const from = text.indexOf(start);
  const to = from === -1 ? -1 : text.indexOf(end, from);
  if (from !== -1 && to !== -1) {
    return `${text.slice(0, from)}${block}${text.slice(to + end.length)}`;
  }
  const before = text.trimEnd();
  return `${before === '' ? '' : `${before}\n\n`}${heading}\n\n${block}\n`;
}

/**
 * Parses previously recorded standard versions from an existing `<dir>/README.md`.
 * @param readmeText Existing README contents.
 * @param existingIds Already-installed standard IDs.
 * @returns Map from standard ID to its recorded rede version string.
 */
function parseExistingVersions(
  readmeText: string,
  existingIds: readonly string[],
): Map<string, string> {
  const versions = new Map<string, string>();
  const legacyMarker = 'Adopted from [rede ';
  const legacyStart = readmeText.indexOf(legacyMarker);
  if (legacyStart !== -1) {
    const versionStart = legacyStart + legacyMarker.length;
    const legacyEnd = readmeText.indexOf(']', versionStart);
    const legacyVersion =
      legacyEnd === -1 ? '' : readmeText.slice(versionStart, legacyEnd);
    if (VERSION_TOKEN.test(legacyVersion)) {
      for (const id of existingIds) {
        versions.set(id, legacyVersion);
      }
    }
  }

  for (const line of readmeText.split(/\r?\n/)) {
    const linkStart = line.indexOf('](');
    if (linkStart === -1) {
      continue;
    }
    const mdEnd = line.indexOf('.md)', linkStart + 2);
    if (mdEnd === -1) {
      continue;
    }
    const id = line.slice(linkStart + 2, mdEnd);
    if (id === '' || id.includes(')')) {
      continue;
    }
    const redePos = line.indexOf('rede v', mdEnd + 4);
    if (redePos === -1) {
      continue;
    }
    const versionStart = redePos + 'rede v'.length;
    let versionEnd = versionStart;
    while (
      versionEnd < line.length &&
      line[versionEnd] !== ')' &&
      !isAsciiWhitespace(line[versionEnd] ?? '')
    ) {
      versionEnd += 1;
    }
    const version = line.slice(versionStart, versionEnd);
    if (VERSION_TOKEN.test(version)) {
      versions.set(id, version);
    }
  }

  return versions;
}

/**
 * Renders the body of the `Always` section for `AGENTS.md`.
 * @param standards Sorted adopted standards metadata.
 * @param standardsRelPath POSIX path to the standards folder relative to `repoRoot`.
 * @param agentsRelPath POSIX path to `AGENTS.md` relative to `repoRoot`.
 * @param repoRoot Repository root directory.
 * @returns Markdown body between the `famiglio:always` markers.
 */
function renderAlwaysSection(
  standards: readonly AdoptedStandardMetadata[],
  standardsRelPath: string,
  agentsRelPath: string,
  repoRoot: string,
): string {
  const readmeLink = path.posix.join(standardsRelPath, 'README.md');
  const parts: string[] = [
    `The standards are in [\`${standardsRelPath}/\`](${readmeLink}). Follow these requirements in every change; the others are in the standards.`,
  ];

  for (const standard of standards) {
    if (standard.always.length === 0) {
      continue;
    }
    parts.push(`### ${standard.title}`, standard.always.join('\n'));
    const localRelPath = path.posix.join(
      standardsRelPath,
      `${standard.id}.local.md`,
    );
    if (!existsSync(path.join(repoRoot, localRelPath))) {
      continue;
    }
    const fromAgents = path.posix.relative(
      path.posix.dirname(agentsRelPath),
      localRelPath,
    );
    parts.push(
      `Departures of this project: [${standard.id}.local.md](${fromAgents}).`,
    );
  }

  return parts.join('\n\n');
}

/**
 * Writes downloaded standards into `standardsDir`, rewrites links, and updates
 * `<dir>/README.md` and `AGENTS.md` (AG-3, AG-7, AG-8).
 * @param options Adoption paths, version, and downloaded standard contents.
 * @returns An {@link AdoptStandardsSummary} describing written files and adopted IDs.
 */
export function applyAdoptedStandards(
  options: ApplyAdoptedStandardsOptions,
): AdoptStandardsSummary {
  const repoRoot = path.resolve(options.repoRoot);
  const standardsDir = resolveStandardsDir(
    repoRoot,
    path.relative(repoRoot, options.standardsDir),
    repoRoot,
  );
  const repository = options.repository ?? DEFAULT_REDE_REPOSITORY;
  const agentsRelPath = options.agentsFile ?? 'AGENTS.md';
  const tag = `v${options.version}`;
  const releaseBaseUrl = `https://github.com/${repository}/blob/${tag}`;
  const standardsRelPath = toRepoPosixPath(repoRoot, standardsDir);

  mkdirSync(standardsDir, { recursive: true });

  const existingIds = listInstalledStandardIds(standardsDir);
  const adoptedIds = new Set([
    ...existingIds,
    ...options.downloadedFiles.keys(),
  ]);
  const writtenFiles: string[] = [];

  for (const [id, rawMarkdown] of options.downloadedFiles) {
    const rewritten = rewriteStandardLinks(
      rawMarkdown,
      adoptedIds,
      releaseBaseUrl,
    );
    writeFileSync(path.join(standardsDir, `${id}.md`), rewritten);
    writtenFiles.push(path.posix.join(standardsRelPath, `${id}.md`));
  }

  const readmePath = path.join(standardsDir, 'README.md');
  const existingReadme = existsSync(readmePath)
    ? readFileSync(readmePath, 'utf8')
    : '';
  const versions = parseExistingVersions(existingReadme, existingIds);
  for (const id of options.downloadedFiles.keys()) {
    versions.set(id, options.version);
  }

  const sortedIds = [...adoptedIds].toSorted((left, right) =>
    left.localeCompare(right),
  );
  const standards = sortedIds.map((id) =>
    extractAdoptedMetadata(
      id,
      readFileSync(path.join(standardsDir, `${id}.md`), 'utf8'),
    ),
  );

  const listBody = [
    'Never edit these copies: record a departure in `<id>.local.md`, or in an ADR (AG-8).',
    standards
      .map((standard) => {
        const version = versions.get(standard.id) ?? options.version;
        return `- [${standard.title}](${standard.id}.md): ${standard.summary} (rede v${version})`;
      })
      .join('\n'),
  ].join('\n\n');

  writeFileSync(
    readmePath,
    replaceBetweenMarkers(
      existingReadme === '' ? '# Standards\n' : existingReadme,
      LIST_START,
      LIST_END,
      listBody,
      '## Adopted standards',
    ),
  );
  writtenFiles.push(path.posix.join(standardsRelPath, 'README.md'));

  const agentsPath = path.join(repoRoot, agentsRelPath);
  const existingAgents = existsSync(agentsPath)
    ? readFileSync(agentsPath, 'utf8')
    : '# AGENTS.md\n';

  writeFileSync(
    agentsPath,
    replaceBetweenMarkers(
      existingAgents,
      ALWAYS_START,
      ALWAYS_END,
      renderAlwaysSection(standards, standardsRelPath, agentsRelPath, repoRoot),
      '## Always',
    ),
  );
  writtenFiles.push(agentsRelPath);

  return {
    tag,
    version: options.version,
    standardsDir,
    writtenFiles,
    adoptedIds: sortedIds,
  };
}
