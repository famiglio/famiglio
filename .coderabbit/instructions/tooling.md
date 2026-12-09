---
id: tooling
name: Tooling configuration
paths:
  - 'package.json'
  - 'pnpm-workspace.yaml'
  - '.nvmrc'
  - '.editorconfig'
  - '.gitattributes'
  - '.gitignore'
  - '.prettierignore'
  - '*.config.mjs'
  - '.config/**'
  - '.github/**'
  - '.vscode/**'
  - '.coderabbit.yaml'
  - '.coderabbit/**'
---

The tooling follows the ADRs in `docs/adr/` and the standards in
`docs/standards/` (and the `@famiglio/*` packages of `famiglio/spellbook`):

- Changes agree with the ADRs in `docs/adr/`. A change that contradicts an
  accepted ADR needs a new ADR (DOC-8).
- `engines.node` in `package.json` agrees with `.nvmrc`, and `packageManager`
  matches `devEngines.packageManager` (NP-1, RB-4).
- Configs extend the `@famiglio/*` packages instead of copying their rules
  (QC-3). Flag local overrides that have no comment explaining why.
- Every `@famiglio/*` package is on the same major version, and new entries
  in `minimumReleaseAgeExclude` name an exact version with the reason and
  when to remove it (DP-13).
- Hooks in `.config/lefthook.yml` stay fast and check only staged files in
  `pre-commit` (QC-11, QC-12).
- GitHub Actions pin third-party actions to a full 40-character commit SHA
  and set the least `permissions` they need (CI-8, CI-9).
- `.coderabbit.yaml` uses the v3 schema with `inheritance: true` (PR-13):
  path-specific instructions go in `.coderabbit/instructions/`, not in the
  YAML.
