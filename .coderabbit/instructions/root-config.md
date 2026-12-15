---
id: root-config
name: Root configuration
paths:
  - 'package.json'
  - '.nvmrc'
  - '.gitignore'
  - '.gitattributes'
  - '.editorconfig'
  - 'LICENSE'
  - 'AGENTS.md'
  - 'CLAUDE.md'
  - 'GEMINI.md'
---

Check the root files against these standards:

- [Repository baseline](../../docs/standards/repository-baseline.md) for the files of the root and the pinned versions.
- [Node.js projects](../../docs/standards/node-projects.md) and [Naming](../../docs/standards/naming.md) for `package.json` and its scripts.
- [Dependencies](../../docs/standards/dependencies.md) for a change to the dependencies.
- [AI agents](../../docs/standards/ai-agents.md) for `AGENTS.md`, `CLAUDE.md` and `GEMINI.md`.

Also check that:

- A script has the same name as in `famiglio/spellbook`, when both repositories have it.
- A new entry in `dependencies` is used in `src/`: every user of the CLI installs it.
- A change to `bin`, `exports` or `files` is intended: they are the public surface of the package (RL-3).
