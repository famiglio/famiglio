---
id: docs
name: Documentation
paths:
  - 'README.md'
  - 'CONTRIBUTING.md'
  - 'CODE_OF_CONDUCT.md'
  - 'SECURITY.md'
  - 'docs/**'
exclude:
  - 'docs/adr/**'
  - 'docs/standards/**'
---

Check the documentation against the [documentation standard](../../docs/standards/documentation.md) (DOC-1, DOC-9, DOC-10, DOC-17).

Also check that:

- Every `pnpm` command exists in `package.json`, and `docs/development-tools.md` lists every script that a person runs.
- The commands and options of the CLI match its help, in `src/help.ts`.
