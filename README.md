# starter-node-cli

The Famiglio starter for single-package Node.js TypeScript CLIs. It includes a
strict TypeScript build, a Vitest test suite with V8 coverage, the shared
quality tools, and the repository baseline from the
[Famiglio standards](https://github.com/famiglio/rede).

Use it to create a Node.js TypeScript CLI. For a library, a web app or a
monorepo, start from the matching starter instead.

## Create a repository from it

```sh
gh repo create <owner>/<name> --template famiglio/starter-node-cli --private --clone
cd <name>
```

Then replace the package name, description and repository in `package.json`,
and the license holder in `LICENSE`. Replace the vulnerability-reporting URL
in `SECURITY.md` and `.github/ISSUE_TEMPLATE/config.yml`.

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
gh repo clone famiglio/starter-node-cli
cd starter-node-cli
pnpm install
```

`pnpm install` also installs the Git hooks: they lint, format and
spell-check the staged files, and check the commit message with Commitlint. Run `pnpm commit`
to write a commit message with a prompt.

## Checks

| Command                   | What it does                         |
| ------------------------- | ------------------------------------ |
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
| `pnpm build`              | Compiles TypeScript into `dist/`     |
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
