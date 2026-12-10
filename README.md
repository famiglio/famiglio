# famiglio

A purple, emoji-rich, witchy command-line familiar for Famiglio, built in strict
TypeScript with a large `figlet` terminal header and truecolor purple styling
powered by `chalk`.

## Prerequisites

- Git and the [GitHub CLI](https://cli.github.com/)
- Node.js, the version in [`.nvmrc`](.nvmrc)
- [pnpm](https://pnpm.io/), the version in the `packageManager` field of
  [`package.json`](package.json)

Node.js and pnpm versions are pinned in [`.nvmrc`](.nvmrc) and
[`package.json`](package.json).

[Development tools](docs/development-tools.md) explains how to install the
optional local CLIs (CodeRabbit, Renovate and Socket) and lists their scripts.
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
pnpm famiglio
pnpm famiglio -h
pnpm famiglio --help
pnpm dev
```

Or run the compiled CLI via `pnpm start` or `node`:

```sh
pnpm start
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
pnpm famiglio adopt standards
pnpm famiglio adopt standards --dir=./docs/standards

# Non-interactive modes (mutually exclusive)
pnpm famiglio adopt standards --all
pnpm famiglio adopt standards --category=workflow,code
pnpm famiglio adopt standards --workflow --code

# Subcommand help
pnpm famiglio adopt standards --help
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
pnpm famiglio configure

# Configure individual tools
pnpm famiglio configure git
pnpm famiglio configure editor
pnpm famiglio configure editor --vscode
pnpm famiglio configure editor --no-vscode --force
pnpm famiglio configure renovate

# Overview and per-tool help
pnpm famiglio configure --help
pnpm famiglio configure editor --help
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

| Command                   | What it does                         |
| ------------------------- | ------------------------------------ |
| `pnpm dev`                | Runs the CLI from source with `tsx`  |
| `pnpm famiglio`           | Runs the CLI from source with `tsx`  |
| `pnpm start`              | Runs the built `famiglio` CLI        |
| `pnpm build`              | Compiles TypeScript into `dist/`     |
| `pnpm lint+fmt:check`     | Every check, without changing files  |
| `pnpm lint+fmt:fix`       | Fixes what the tools can fix         |
| `pnpm lint:check`         | ESLint, CSpell, TypeScript and hooks |
| `pnpm lint:types`         | Checks TypeScript types              |
| `pnpm lint:fix`           | Fixes what ESLint can fix            |
| `pnpm lint:spelling`      | Checks the spelling with CSpell      |
| `pnpm fmt:check`          | Checks formatting with Prettier      |
| `pnpm fmt:fix`            | Formats the files with Prettier      |
| `pnpm test`               | Runs the Vitest suite                |
| `pnpm test:coverage`      | Runs tests with V8 coverage          |
| `pnpm audit:dependencies` | Reports high-severity advisories     |

CI runs the same checks on every pull request and push to `main`, with the
pull request title and the workflows, in [`.github/workflows/`](.github/workflows/).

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
pnpm apply:repository-settings --dry-run
pnpm apply:repository-settings
```

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems as
[SECURITY.md](SECURITY.md) says.

## License

[MIT](LICENSE)
