---
id: root-config
name: Root Config Reviews
paths:
  - 'package.json'
  - 'pnpm-workspace.yaml'
  - '.nvmrc'
  - '.gitignore'
  - '.gitattributes'
  - '.editorconfig'
  - 'README.md'
  - 'LICENSE'
  - 'AGENTS.md'
  - 'CLAUDE.md'
  - 'GEMINI.md'
  - 'CONTRIBUTING.md'
  - 'CODE_OF_CONDUCT.md'
  - 'SECURITY.md'
---

Root configuration files set up this single-package repository.

## Rules

- **Private package**: `package.json` keeps `"private": true` until the CLI is intended for publication (NP-2).
- **Runtime pins**: `.nvmrc` holds the exact Node.js version, `engines.node` its lower bound, and `packageManager` the pnpm version (RB-4, NP-1). `devEngines` stays out of `package.json`.
- **Public surface**: `bin`, `exports` and `files` are what users get. Removing or renaming an entry is a breaking change (RL-3).
- **Script naming**: `action[:target][:modifier]`, with the same names as `famiglio/spellbook` (NM-7).
- **Commands in documentation**: every command in `README.md`, `AGENTS.md` and `CONTRIBUTING.md` exists in `package.json` (AG-2, DOC-17).
- **Lock files tracked**: Never ignore `pnpm-lock.yaml` (RB-6).
- **No generated files**: Never track `node_modules/`, `dist/`, `coverage/`, `*.tsbuildinfo`, `*.log`, `.DS_Store` (RB-7).
- **LF line endings**: `.gitattributes` stores text with LF, marks binary (RB-8).
- **EditorConfig**: `root = true`, from `@famiglio/ide-config` (RB-9).

## High-Risk Changes

- Changing `dependencies`, which every user of the CLI installs.
- Changing the Node.js or pnpm version pins.
- Editing the requirements or the commands in `AGENTS.md`.
