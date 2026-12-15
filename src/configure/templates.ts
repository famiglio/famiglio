/**
 * @file Embedded Famiglio configuration templates and onboarding URLs for
 * non-npm repository files (`.gitattributes`, `.github/renovate.json5`).
 */

/**
 * GitHub App installation URL for Renovate.
 */
export const RENOVATE_APP_URL = 'https://github.com/apps/renovate';

/**
 * Mend Developer Portal URL for managing Renovate repositories.
 */
export const RENOVATE_DASHBOARD_URL = 'https://developer.mend.io/';

/**
 * Embedded `.gitattributes` template following the Famiglio repository-baseline standard (RB-8).
 */
export const GITATTRIBUTES_TEMPLATE = `# Line endings and binary files, as the repository-baseline standard says (RB-8).

# Default: let Git detect text files, store them with LF, and check them out with LF
# on every platform, whatever the contributor's core.autocrlf setting.
* text=auto eol=lf

# Windows-only scripts need CRLF to run correctly under cmd.exe.
*.bat text eol=crlf
*.cmd text eol=crlf

# Language-aware diff hunks (better function/section headers in \`git diff\`).
*.py text diff=python
*.md text diff=markdown
*.css text diff=css
*.scss text diff=css
*.html text diff=html
*.sh text eol=lf diff=bash

# SVG is XML text: keep it diffable and normalized.
*.svg text

# Images
*.ico binary
*.png binary
*.jpg binary
*.jpeg binary
*.gif binary
*.webp binary
*.avif binary
*.bmp binary

# Fonts
*.woff binary
*.woff2 binary
*.ttf binary
*.otf binary
*.eot binary

# Documents
*.pdf binary

# Audio and video
*.mp3 binary
*.mp4 binary
*.webm binary
*.ogg binary
*.wav binary

# Archives
*.zip binary
*.gz binary
*.tgz binary
*.7z binary

# Lock files: mark generated for GitHub UI/language stats while keeping text diffs readable (DP-11).
# JavaScript / TypeScript
pnpm-lock.yaml linguist-generated=true
package-lock.json linguist-generated=true
npm-shrinkwrap.json linguist-generated=true
yarn.lock linguist-generated=true
bun.lock linguist-generated=true
bun.lockb binary linguist-generated=true
deno.lock linguist-generated=true

# Python
uv.lock linguist-generated=true
poetry.lock linguist-generated=true
Pipfile.lock linguist-generated=true
pdm.lock linguist-generated=true

# Other ecosystems
Cargo.lock linguist-generated=true
go.sum linguist-generated=true
composer.lock linguist-generated=true
Gemfile.lock linguist-generated=true
flake.lock linguist-generated=true
`;

/**
 * Renders the `.github/renovate.json5` configuration template with the given
 * `minimumReleaseAge` delay in days (DP-7, DP-9).
 * @param minimumReleaseAgeDays Positive integer number of days for Renovate's release delay (default `3`).
 * @returns Formatted JSON5 configuration string.
 */
export function renderRenovateConfig(minimumReleaseAgeDays = 3): string {
  if (
    !Number.isSafeInteger(minimumReleaseAgeDays) ||
    minimumReleaseAgeDays < 1
  ) {
    throw new Error(
      `Renovate minimumReleaseAgeDays must be a positive integer, received ${String(minimumReleaseAgeDays)}.`,
    );
  }

  const unit = minimumReleaseAgeDays === 1 ? 'day' : 'days';
  return String.raw`// Renovate configuration, from the configure-renovate skill of rede.
// Docs: https://docs.renovatebot.com/configuration-options/
{
  $schema: 'https://docs.renovatebot.com/renovate-schema.json',
  extends: [
    'config:recommended',
    // Refresh the transitive dependencies in pnpm-lock.yaml once a week.
    ':maintainLockFilesWeekly',
    // Pin the GitHub Actions to a commit SHA, with the version in a comment.
    'helpers:pinGitHubActionDigests',
  ],
  // Times are in UTC.
  schedule: ['before 6am on monday'],
  labels: ['dependencies'],

  // Commit messages must pass @famiglio/commitlint-config: "deps" is not an
  // allowed scope and the header is limited to 72 characters, so the commits
  // use the "build" type with no scope and a short topic, for example
  // "build: update eslint to v10.16.0".
  semanticCommits: 'enabled',
  semanticCommitType: 'build',
  semanticCommitScope: null,
  commitMessageTopic: '{{depName}}',

  // pnpm refuses to install versions younger than its minimumReleaseAge
  // (1 day by default), so Renovate waits longer than that before it
  // proposes a release.
  minimumReleaseAge: '${String(minimumReleaseAgeDays)} ${unit}',
  internalChecksFilter: 'strict',
  internalChecksAsSuccess: true,
  // An existing branch still gets the pending versions, so open the pull
  // request only once they are old enough for pnpm to install them.
  prCreation: 'not-pending',

  // The versions live in the devDependencies of package.json. Keep the ranges
  // as they are written and only bump them.
  rangeStrategy: 'bump',

  packageRules: [
    {
      description: 'Override the "chore" and "fix(deps)" types that config:recommended sets.',
      matchPackageNames: ['*'],
      semanticCommitType: 'build',
      semanticCommitScope: null,
    },
    {
      description: 'Keep the engines range: raise it by hand together with .nvmrc.',
      matchDepTypes: ['engines'],
      enabled: false,
    },
    {
      description: 'Keep the major-only Node.js version of .nvmrc.',
      matchManagers: ['nvm'],
      rangeStrategy: 'replace',
    },
    {
      description: 'Skip the nightly builds of TypeScript 7: only take betas, RCs and stable releases. Remove once TypeScript 7 is stable and replaces @typescript/native.',
      // The dependency is an alias of the typescript package, so match the alias.
      matchDepNames: ['@typescript/native'],
      allowedVersions: '!/-dev\\./',
    },
    {
      description: 'Workflow updates use the "ci" commit type.',
      matchManagers: ['github-actions'],
      semanticCommitType: 'ci',
    },
    {
      description: 'Group the non-major updates of the GitHub Actions.',
      matchManagers: ['github-actions'],
      matchUpdateTypes: ['minor', 'patch', 'digest', 'pinDigest'],
      groupName: 'GitHub Actions',
    },
    {
      description: 'Group the non-major updates of the npm packages.',
      matchManagers: ['npm'],
      matchUpdateTypes: ['minor', 'patch'],
      groupName: 'npm non-major dependencies',
    },
    {
      description: 'Group the non-major updates of @famiglio packages, which are released together from famiglio/spellbook.',
      matchManagers: ['npm'],
      matchPackageNames: ['@famiglio/**'],
      matchUpdateTypes: ['minor', 'patch'],
      groupName: 'famiglio spellbook packages',
    },
  ],
}
`;
}

/**
 * Default embedded `.github/renovate.json5` template (3-day release delay, DP-9).
 */
export const RENOVATE_CONFIG_TEMPLATE: string = renderRenovateConfig(3);
