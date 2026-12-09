# ADR 0001: Build famiglio/starter as a language-neutral template

- **Status:** Accepted
- **Date:** 2026-12-09
- **Issue:** [#7](https://github.com/famiglio/starter/issues/7)

## Context

The `bootstrap-repository` skill of rede starts a new repository from one of
four starters: `famiglio/starter-package`, `famiglio/starter-monorepo`,
`famiglio/starter-nextjs`, or `famiglio/starter` for any other project. This
repository is that last starter, and it was empty.

Projects created from it can use any language: Python, Go, Rust, or none at
all. Whatever goes in the template, every one of them inherits it, and
removing a file from many repositories later costs more than leaving it out
now.

## Decision

We build `famiglio/starter` as a language-neutral template:

1. It holds the files of the repository-baseline standard: the README, the
   license, the community files, `.gitignore`, `.gitattributes`,
   `.editorconfig`, the VS Code settings and the GitHub templates.
2. It uses Node.js and pnpm only for the checks of the whole repository:
   ESLint, Prettier, CSpell, Commitlint, czg and Lefthook. ESLint lints and
   fixes more than code: Markdown, JSON, JSONC, JSON5, CSS, shell scripts,
   and the TypeScript and JavaScript scripts and configurations. The
   template has no application code and no tests.
3. It adopts every Famiglio standard in `docs/standards/` and `AGENTS.md`, so
   agents know the conventions of any language a project picks.
4. It is marked as a template repository on GitHub, so that
   `gh repo create --template famiglio/starter` works.

## Consequences

### Positive

- A new project of any language starts with the same baseline, hooks, CI and
  agent instructions.
- A Python, Go or Rust project needs only its own tools on top.

### Negative

- Projects that do not use JavaScript still need Node.js and pnpm for the
  formatting, spelling and commit checks.
- The "Always" section of `AGENTS.md` lists requirements for languages that
  a project may not use, so it is long.

### Neutral

- Each project adds its own `test` script, and the test job of its CI
  workflow.

## Alternatives considered

- **A Node.js and TypeScript template.** Rejected: `famiglio/starter-package`
  covers TypeScript, and the other languages would have to remove its files.
- **No ESLint, because the template has no application code.** Rejected by
  the maintainer: the repository is mostly Markdown and JSON, and its
  scripts are TypeScript and shell, which ESLint lints and fixes.
- **Only the baseline files, with no tools.** Rejected: each project would
  set up the hooks and the CI checks again, and they would drift apart.
- **Only the standards of the workflow and repository groups.** Rejected by
  the maintainer, who chose to adopt every standard.
