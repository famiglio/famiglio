# famiglio

🐾 Your terminal familiar for effortless DX. Summon configs, automate workflows,
and cast away boilerplate in one command.

## Prerequisites

- Git and the [GitHub CLI](https://cli.github.com/)
- Node.js, the version in [`.nvmrc`](.nvmrc)
- [pnpm](https://pnpm.io/), the version in the `packageManager` field of
  [`package.json`](package.json)

[Development tools](docs/development-tools.md) explains how to install these
tools and the optional ones, and lists every script.
[GitHub apps](docs/github-apps.md) lists the apps that run on pull requests.

## Set up

```sh
gh repo clone famiglio/famiglio
cd famiglio
pnpm install
pnpm build
```

`pnpm install` also installs the Git hooks: they lint, format and spell-check
the staged files, and check the commit message with Commitlint. Run
`pnpm commit` to write a commit message with a prompt.

## Usage

Run the CLI directly from TypeScript source via `tsx` (no build required):

```sh
pnpm dev
pnpm dev -h
pnpm dev --help
```

Or build it with `pnpm build`, and run the compiled CLI:

```sh
node dist/bin.js
node dist/bin.js -h
node dist/bin.js --help
```

When linked on your `PATH` through the `famiglio` binary entry in
[`package.json`](package.json), the same invocations apply:

```sh
famiglio
famiglio -h
famiglio --help
```

Invoking `famiglio` with no arguments, `-h`, or `--help` produces identical
witchy purple help output. Unknown options or unexpected positional arguments
write an error to `stderr` and exit with code `1`. Set `NO_COLOR=1` to disable
ANSI color codes.

### Adopt standards

Fetch the latest SemVer release tag from
[`famiglio/rede`](https://github.com/famiglio/rede/tags), adopt the selected
standards into `{repoRoot}/docs/standards` (or a custom `--dir` inside the
repository), rewrite non-adopted relative links toward the release tag, and
update `<dir>/README.md` and `AGENTS.md` (preserving `*.local.md` departures):

```sh
# Interactive grouped checkboxes (pre-selects already-adopted standards)
pnpm dev adopt standards
pnpm dev adopt standards --dir=./docs/standards

# Non-interactive modes (mutually exclusive)
pnpm dev adopt standards --all
pnpm dev adopt standards --category=workflow,code
pnpm dev adopt standards --workflow --code

# Subcommand help
pnpm dev adopt standards --help
```

Supported category slugs for `--category` and shorthand boolean flags:
`workflow` (`--workflow`), `repository` (`--repository`), `code` (`--code`),
`security-operations` (`--security-operations`), and `project-types`
(`--project-types`). Category shorthand flags can be combined with each other,
while `--all`, `--category`, and shorthand flags are mutually exclusive.

Set `GITHUB_TOKEN` to authenticate the GitHub tags API lookup and avoid
anonymous rate limits.

### Configure repository tooling

Configure Famiglio repository files and devDependencies interactively or one
tool at a time:

```sh
# Interactive multi-select wizard
pnpm dev configure

# Configure individual tools
pnpm dev configure git
pnpm dev configure editor
pnpm dev configure editor --vscode
pnpm dev configure editor --no-vscode --force
pnpm dev configure renovate

# Overview and per-tool help
pnpm dev configure --help
pnpm dev configure editor --help
```

| Tool       | What it configures                                                                                                                                                                                          |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git`      | Writes `.gitattributes` for LF line endings, language-aware diffs, binary rules, and generated lock files (RB-8).                                                                                           |
| `editor`   | Installs `@famiglio/editorconfig` and copies `.editorconfig`; with `--vscode` (or interactive prompt), installs `@famiglio/vscode-config` and copies `.vscode/extensions.json` and `.vscode/settings.json`. |
| `renovate` | Writes `.github/renovate.json5` (DP-9) and prints links to enable the Renovate GitHub App and Mend web dashboard.                                                                                           |

Existing files prompt for overwrite confirmation in interactive terminals, are
skipped in non-interactive runs, and can be overwritten directly with `--force`.
The package manager (`pnpm`, `npm`, `yarn`, or `bun`) is detected from
`package.json` or lock files (defaulting to `pnpm`).

## Checks

The scripts that you need most often.
[Development tools](docs/development-tools.md#scripts) lists all of them.

| Command                   | What it does                                                |
| ------------------------- | ----------------------------------------------------------- |
| `pnpm dev`                | Runs the CLI from source with `tsx`                         |
| `pnpm build`              | Compiles TypeScript into `dist/`                            |
| `pnpm lint+fmt:check`     | Every check, without changing files                         |
| `pnpm lint+fmt:fix`       | Fixes what the tools can fix                                |
| `pnpm lint:check`         | ESLint, CSpell, TypeScript and hooks                        |
| `pnpm lint:code`          | Checks every file with ESLint                               |
| `pnpm lint:types`         | Checks TypeScript types                                     |
| `pnpm lint:fix`           | Fixes what ESLint can fix                                   |
| `pnpm lint:spelling`      | Checks the spelling with CSpell                             |
| `pnpm fmt:check`          | Checks formatting with Prettier                             |
| `pnpm fmt:fix`            | Formats the files with Prettier                             |
| `pnpm test`               | Runs the Vitest suite                                       |
| `pnpm test:coverage`      | Runs tests with V8 coverage                                 |
| `pnpm audit:dependencies` | Reports high-severity advisories                            |
| `pnpm validate:configs`   | Checks the CodeRabbit, Lefthook and Renovate configurations |
| `pnpm preview:pack`       | Lists the files of the npm package                          |

CI runs the checks and the tests on every pull request and push to `main`, with the
workflows in [`.github/workflows/`](.github/workflows/). On a pull request, it
also checks the title and each commit message with Commitlint.

ESLint lints Markdown, JSON, JSONC, JSON5, CSS, shell scripts, JavaScript and
TypeScript, with the `recommended` configuration of `@famiglio/eslint-plugin`.
Source files live in `src/`; tests live in `tests/`. Compiled output goes into
`dist/`.

## Repository settings

[`.github/rulesets/protect-default-branch.json`](.github/rulesets/protect-default-branch.json)
protects `main`: pull requests only, squash merges, and the CI checks. An
administrator applies it, with the merge options and the labels, from an
up-to-date `main`:

```sh
pnpm preview:settings:repository
pnpm apply:settings:repository
```

The first command only shows what would change.

### Change a required CI job

The ruleset requires the CI jobs by name, so a pull request that renames or
removes one waits forever for the old name
([branch protection](docs/standards/branch-protection.md)). Follow this order:

1. To rename or remove a job, an administrator first removes the old check from
   the live ruleset, in **Settings → Rules → Rulesets** on GitHub. Skip this
   step when you only add a job.
2. Change the workflow, run `pnpm sync:config:ruleset` to write the new checks
   to the ruleset file, and commit both in one pull request.
3. After the merge, an administrator runs `pnpm apply:settings:repository` from
   an up-to-date `main`, so that the new checks become required.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems as
[SECURITY.md](SECURITY.md) says.

## License

[MIT](LICENSE)
