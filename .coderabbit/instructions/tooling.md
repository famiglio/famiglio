---
id: tooling
name: Tooling configuration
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
  - '.github/renovate.json5'
  - '.coderabbit.yaml'
  - '.coderabbit/**'
---

Tooling changes affect every commit. Check them against these standards:

- [Quality checks](../../docs/standards/quality-checks.md) for the linters, the formatter and the Git hooks.
- [Dependencies](../../docs/standards/dependencies.md) for `pnpm-workspace.yaml` and Renovate.
- [TypeScript](../../docs/standards/typescript.md) for the `tsconfig` files.
- [Pull requests](../../docs/standards/pull-requests.md) for CodeRabbit (PR-13).

Also check that:

- A local override of a `@famiglio/*` configuration has a comment that says why.
- Every spellbook package in `package.json` is on the same major version.
- `.github/renovate.json5` and the template in `src/configure/templates.ts` change together.
- `.prettierignore` uses only `.gitignore` syntax: Prettier ignores `!(...)` patterns without a warning.
