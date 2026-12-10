/**
 * @file Fetches Famiglio rede release tags, standard catalogs, and standard
 * Markdown files from GitHub. Reads GITHUB_TOKEN.
 */

/**
 * Default GitHub repository hosting Famiglio standards.
 */
export const DEFAULT_REDE_REPOSITORY = 'famiglio/rede';

/**
 * Maximum response size accepted from GitHub endpoints (1 MiB).
 */
export const MAX_RESPONSE_BYTES = 1_048_576;

/**
 * Default network timeout in milliseconds for GitHub requests.
 */
export const DEFAULT_TIMEOUT_MS = 15_000;

/**
 * Maximum number of concurrent standard file downloads.
 */
export const MAX_FETCH_CONCURRENCY = 6;

/**
 * Supported standard category slugs matching `famiglio/rede`.
 */
export const STANDARD_CATEGORIES: readonly [
  'workflow',
  'repository',
  'code',
  'security-operations',
  'project-types',
] = [
  'workflow',
  'repository',
  'code',
  'security-operations',
  'project-types',
] as const;

/**
 * Union of supported standard category slugs.
 */
export type StandardCategory = (typeof STANDARD_CATEGORIES)[number];

/**
 * Human-readable display labels for each {@link StandardCategory}.
 */
export const CATEGORY_LABELS: Readonly<Record<StandardCategory, string>> = {
  workflow: 'Workflow',
  repository: 'Repository',
  code: 'Code',
  'security-operations': 'Security and operations',
  'project-types': 'Project types',
};

/**
 * Metadata for one standard listed in `famiglio/rede`'s `standards/README.md`.
 */
export interface StandardCatalogEntry {
  /**
  Kebab-case standard identifier (file basename without `.md`).
  */
  readonly id: string;
  /**
  Human-readable title of the standard.
  */
  readonly title: string;
  /**
  Requirement ID prefix such as `IW` or `TS`.
  */
  readonly prefix: string;
  /**
  One-line summary of the standard.
  */
  readonly summary: string;
  /**
  Category slug that the standard belongs to.
  */
  readonly category: StandardCategory;
  /**
  Display label of the standard's category.
  */
  readonly categoryLabel: string;
}

/**
 * Resolved release tag and SemVer string for `famiglio/rede`.
 */
export interface RedeRelease {
  /**
  Git tag name including the leading `v`, such as `v0.10.0`.
  */
  readonly tag: string;
  /**
  Normalized SemVer version without the leading `v`, such as `0.10.0`.
  */
  readonly version: string;
}

/**
 * Fetch implementation signature accepted by rede client functions.
 */
export type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;

/**
 * Options for contacting GitHub to resolve tags and download standards.
 */
export interface RedeFetchOptions {
  /**
  GitHub `owner/repo` slug (defaults to `famiglio/rede`).
  */
  readonly repository?: string;
  /**
  Optional fetch implementation override for testing.
  */
  readonly fetchFn?: FetchFn;
  /**
  Optional GitHub bearer token override (defaults to `process.env.GITHUB_TOKEN`).
  */
  readonly token?: string;
  /**
  Request timeout in milliseconds (defaults to {@link DEFAULT_TIMEOUT_MS}).
  */
  readonly timeoutMs?: number;
}

const SEMVER_TAG = /^v(\d+)\.(\d+)\.(\d+)$/;
const STANDARD_ID = /^[a-z0-9-]+$/;
const PREFIX_CODE = /^[A-Z0-9]+$/;
const REPOSITORY_SLUG = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

const HEADING_TO_CATEGORY: Readonly<Record<string, StandardCategory>> = {
  workflow: 'workflow',
  repository: 'repository',
  code: 'code',
  'security and operations': 'security-operations',
  'security-operations': 'security-operations',
  'project types': 'project-types',
  'project-types': 'project-types',
};

/**
 * Parses a validated `vX.Y.Z` tag into numeric SemVer components.
 * @param tag Git tag name.
 * @returns Tuple of `[major, minor, patch]`, or `undefined` if not a stable SemVer tag.
 */
function parseSemverTag(
  tag: string,
): readonly [number, number, number] | undefined {
  const match = SEMVER_TAG.exec(tag);
  if (match === null) {
    return undefined;
  }
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);
  return Number.isSafeInteger(major) &&
    Number.isSafeInteger(minor) &&
    Number.isSafeInteger(patch)
    ? [major, minor, patch]
    : undefined;
}

/**
 * Validates that a GitHub repository slug matches `owner/repo`.
 * @param repository Candidate repository slug.
 * @returns The validated repository slug.
 */
function assertValidRepository(repository: string): string {
  if (!REPOSITORY_SLUG.test(repository)) {
    throw new Error(
      `Invalid GitHub repository "${repository}". Expected "<owner>/<repo>".`,
    );
  }
  return repository;
}

/**
 * Validates that a tag matches `vX.Y.Z`.
 * @param tag Candidate Git tag.
 * @returns The validated tag.
 */
function assertValidTag(tag: string): string {
  if (parseSemverTag(tag) === undefined) {
    throw new Error(`Invalid rede release tag "${tag}". Expected "vX.Y.Z".`);
  }
  return tag;
}

/**
 * Validates that a standard identifier uses lowercase kebab-case ASCII only.
 * @param id Candidate standard ID.
 * @returns The validated standard ID.
 */
function assertValidStandardId(id: string): string {
  if (!STANDARD_ID.test(id)) {
    throw new Error(`Invalid standard identifier "${id}".`);
  }
  return id;
}

/**
 * Resolves the highest SemVer tag (`vX.Y.Z`) from a list of Git tag names.
 * @param tagNames Candidate Git tag names.
 * @returns The latest {@link RedeRelease}.
 */
export function selectLatestReleaseTag(
  tagNames: readonly string[],
): RedeRelease {
  let bestTag: string | undefined;
  let bestParts: readonly [number, number, number] | undefined;

  for (const tag of tagNames) {
    const parts = parseSemverTag(tag);
    if (parts === undefined) {
      continue;
    }
    if (bestParts === undefined) {
      bestTag = tag;
      bestParts = parts;
      continue;
    }
    const isNewer =
      parts[0] > bestParts[0] ||
      (parts[0] === bestParts[0] &&
        (parts[1] > bestParts[1] ||
          (parts[1] === bestParts[1] && parts[2] > bestParts[2])));
    if (!isNewer) {
      continue;
    }

    bestTag = tag;
    bestParts = parts;
  }

  if (bestTag === undefined) {
    throw new Error(
      'No stable SemVer release tags (vX.Y.Z) were found on the rede repository.',
    );
  }

  return {
    tag: bestTag,
    version: bestTag.slice(1),
  };
}

/**
 * Builds HTTP headers for GitHub requests, attaching a bearer token if configured.
 * @param accept Expected `Accept` header value.
 * @param tokenOverride Optional explicit token override.
 * @returns Headers object for `fetch`.
 */
function buildHeaders(
  accept: string,
  tokenOverride?: string,
): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: accept,
    'User-Agent': 'famiglio-cli',
  };
  const token = tokenOverride ?? process.env['GITHUB_TOKEN'];
  if (token !== undefined && token.trim() !== '') {
    headers['Authorization'] = `Bearer ${token.trim()}`;
  }
  return headers;
}

/**
 * Performs a bounded UTF-8 HTTP GET request with timeout and byte-size limit.
 * @param url Request URL.
 * @param accept Expected `Accept` header value.
 * @param options Fetch, token, and timeout overrides.
 * @returns Decoded UTF-8 response text.
 */
async function fetchTextBounded(
  url: string,
  accept: string,
  options?: RedeFetchOptions,
): Promise<string> {
  const fetchFn: FetchFn = options?.fetchFn ?? globalThis.fetch;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const headers = buildHeaders(accept, options?.token);

  let response: Response;
  try {
    response = await fetchFn(url, {
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error: unknown) {
    throw new Error(`Could not fetch ${url}`, { cause: error });
  }

  if (!response.ok) {
    const rateHint =
      response.status === 403 || response.status === 429
        ? ' Set GITHUB_TOKEN to raise the GitHub API rate limit.'
        : '';
    throw new Error(
      `GitHub request failed (${String(response.status)} ${response.statusText}) for ${url}.${rateHint}`,
    );
  }

  const contentLengthHeader = response.headers.get('content-length');
  if (contentLengthHeader !== null) {
    const declaredLength = Number(contentLengthHeader);
    if (
      Number.isFinite(declaredLength) &&
      declaredLength > MAX_RESPONSE_BYTES
    ) {
      throw new Error(
        `Response from ${url} exceeds the ${String(MAX_RESPONSE_BYTES)}-byte limit.`,
      );
    }
  }

  let buffer: ArrayBuffer;
  try {
    buffer = await response.arrayBuffer();
  } catch (error: unknown) {
    throw new Error(`Could not read response body from ${url}`, {
      cause: error,
    });
  }

  if (buffer.byteLength > MAX_RESPONSE_BYTES) {
    throw new Error(
      `Response from ${url} exceeds the ${String(MAX_RESPONSE_BYTES)}-byte limit.`,
    );
  }

  return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
}

/**
 * Validates and extracts tag names from a GitHub `/tags` JSON response.
 * @param payload Parsed JSON value.
 * @returns Array of tag name strings.
 */
function extractTagNames(payload: unknown): string[] {
  if (!Array.isArray(payload)) {
    throw new TypeError(
      'GitHub tags API returned an unexpected non-array payload.',
    );
  }
  const names: string[] = [];
  for (const item of payload) {
    if (
      typeof item === 'object' &&
      item !== null &&
      'name' in item &&
      typeof item.name === 'string'
    ) {
      names.push(item.name);
    }
  }
  return names;
}

/**
 * Fetches the latest SemVer release tag from `https://github.com/famiglio/rede/tags`.
 * @param options Optional repository, fetch implementation, token, and timeout overrides.
 * @returns The latest {@link RedeRelease}.
 */
export async function fetchLatestRedeTag(
  options?: RedeFetchOptions,
): Promise<RedeRelease> {
  const repository = assertValidRepository(
    options?.repository ?? DEFAULT_REDE_REPOSITORY,
  );
  const url = `https://api.github.com/repos/${repository}/tags?per_page=100`;
  const text = await fetchTextBounded(
    url,
    'application/vnd.github+json',
    options,
  );

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error: unknown) {
    throw new Error(`Could not parse GitHub tags JSON from ${url}`, {
      cause: error,
    });
  }

  return selectLatestReleaseTag(extractTagNames(parsed));
}

/**
 * Parses a single Markdown index table row (`| [Title](./id.md) | PREFIX | Summary |`) in linear time.
 * @param line Trimmed table line.
 * @returns Parsed row fields, or `undefined` if the line is not a standard row.
 */
function parseIndexTableRow(line: string):
  | {
      readonly id: string;
      readonly title: string;
      readonly prefix: string;
      readonly summary: string;
    }
  | undefined {
  if (!line.startsWith('|') || !line.endsWith('|')) {
    return undefined;
  }

  const cells = line
    .slice(1, -1)
    .split('|')
    .map((cell) => cell.trim());
  if (cells.length !== 3) {
    return undefined;
  }

  const [standardCell, prefixCell, summaryCell] = cells;
  if (
    standardCell === undefined ||
    prefixCell === undefined ||
    summaryCell === undefined ||
    summaryCell === '' ||
    !PREFIX_CODE.test(prefixCell)
  ) {
    return undefined;
  }

  if (!standardCell.startsWith('[') || !standardCell.endsWith('.md)')) {
    return undefined;
  }

  const linkSplit = standardCell.indexOf('](./');
  if (linkSplit <= 1) {
    return undefined;
  }

  const title = standardCell.slice(1, linkSplit).trim();
  const id = standardCell.slice(linkSplit + 4, -4);
  return title === '' || !STANDARD_ID.test(id)
    ? undefined
    : { id, title, prefix: prefixCell, summary: summaryCell };
}

/**
 * Parses `famiglio/rede`'s `standards/README.md` index into typed catalog entries.
 * @param markdown Markdown contents of `standards/README.md`.
 * @returns Ordered list of {@link StandardCatalogEntry} records.
 */
export function parseStandardsIndex(markdown: string): StandardCatalogEntry[] {
  const entries: StandardCatalogEntry[] = [];
  const seenIds = new Set<string>();
  let isInIndex = false;
  let currentCategory: StandardCategory | undefined;

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (line.startsWith('## ')) {
      isInIndex = line.slice(3).trim().toLowerCase() === 'index';
      currentCategory = undefined;
      continue;
    }

    if (!isInIndex) {
      continue;
    }

    if (line.startsWith('### ')) {
      const headingKey = line.slice(4).trim().toLowerCase();
      currentCategory = HEADING_TO_CATEGORY[headingKey];
      continue;
    }

    if (currentCategory === undefined) {
      continue;
    }

    const row = parseIndexTableRow(line);
    if (row === undefined || seenIds.has(row.id)) {
      continue;
    }

    seenIds.add(row.id);
    entries.push({
      id: row.id,
      title: row.title,
      prefix: row.prefix,
      summary: row.summary,
      category: currentCategory,
      categoryLabel: CATEGORY_LABELS[currentCategory],
    });
  }

  if (entries.length === 0) {
    throw new Error(
      'Could not parse any standards from the rede standards index.',
    );
  }

  return entries;
}

/**
 * Fetches and parses the standards catalog from `famiglio/rede` at a given release tag.
 * @param tag Release tag such as `v0.10.0`.
 * @param options Optional repository, fetch implementation, token, and timeout overrides.
 * @returns Ordered list of {@link StandardCatalogEntry} records.
 */
export async function fetchStandardsCatalog(
  tag: string,
  options?: RedeFetchOptions,
): Promise<StandardCatalogEntry[]> {
  const repository = assertValidRepository(
    options?.repository ?? DEFAULT_REDE_REPOSITORY,
  );
  const validTag = assertValidTag(tag);
  const url = `https://raw.githubusercontent.com/${repository}/${validTag}/standards/README.md`;
  const markdown = await fetchTextBounded(url, 'text/plain', options);
  return parseStandardsIndex(markdown);
}

/**
 * Downloads the selected standard Markdown files from `famiglio/rede` with bounded concurrency.
 * @param tag Release tag such as `v0.10.0`.
 * @param ids Standard identifiers to download.
 * @param options Optional repository, fetch implementation, token, and timeout overrides.
 * @returns Map from standard ID to its raw Markdown text.
 */
export async function fetchStandardFiles(
  tag: string,
  ids: readonly string[],
  options?: RedeFetchOptions,
): Promise<Map<string, string>> {
  const repository = assertValidRepository(
    options?.repository ?? DEFAULT_REDE_REPOSITORY,
  );
  const validTag = assertValidTag(tag);
  const uniqueIds = [...new Set(ids.map((id) => assertValidStandardId(id)))];
  const results = new Map<string, string>();
  let cursor = 0;

  const workerCount = Math.min(MAX_FETCH_CONCURRENCY, uniqueIds.length);
  const workers = Array.from(
    { length: workerCount },
    async (): Promise<void> => {
      while (cursor < uniqueIds.length) {
        const id = uniqueIds[cursor];
        cursor += 1;
        if (id === undefined) {
          break;
        }
        const url = `https://raw.githubusercontent.com/${repository}/${validTag}/standards/${id}.md`;
        const markdown = await fetchTextBounded(url, 'text/plain', options);
        results.set(id, markdown);
      }
    },
  );

  await Promise.all(workers);
  return results;
}
