---
id: tooling
name: Tooling Config Reviews
paths:
  - 'eslint.config.mjs'
  - 'prettier.config.mjs'
  - '.config/**'
  - 'commitlint.config.mjs'
  - 'cz.config.mjs'
  - 'tsconfig*.json'
  - 'tests/tsconfig.json'
  - 'vitest.config.ts'
  - 'pnpm-workspace.yaml'
  - '.prettierignore'
  - '.vscode/**'
  - '.coderabbit.yaml'
  - '.coderabbit/**'
---

Changes to the tooling configuration affect every commit.

## Rules

- **Shared configs first**: Extend the `@famiglio/*` packages of `famiglio/spellbook`, and put project changes after (QC-3). Flag local overrides that have no comment explaining why.
- **Same major version**: Every spellbook package is on the same major version.
- **No TypeScript 7 for ESLint**: Use TypeScript 6 until `typescript-eslint` supports TypeScript 7 (QC-5).
- **Lock file with every manifest change**: DP-2.
- **Release delay**: A new entry in `minimumReleaseAgeExclude` says why and when to remove it (DP-13).
- **Fast hooks**: `.config/lefthook.yml` checks only staged files in `pre-commit` (QC-11, QC-12).
- **Lint grouping**: `lint:` for static checks, `fmt:` for formatting, `lint+fmt:check` runs both (NM-9, NM-10).
- **CodeRabbit**: `.coderabbit.yaml` uses the v3 schema with `inheritance: true` (PR-13). Path-specific instructions go in `.coderabbit/instructions/`.
- **ADRs**: A change that contradicts an accepted ADR needs a new ADR (DOC-8).

## High-Risk Changes

- Adding or removing ESLint rules that change error or warning levels.
- Changing Prettier options that reformat the entire codebase.
- Modifying Lefthook hook stages or commands.
