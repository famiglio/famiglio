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
---

Check the documentation against `docs/standards/documentation.md` and
`docs/standards/ai-agents.md`:

- Files in `docs/standards/<id>.md` are unchanged copies adopted from
  `famiglio/rede` (AG-7, AG-8): flag any direct edit to a copied standard and
  ask for a local departure in `docs/standards/<id>.local.md` or an ADR
  instead.
- Other documentation is written for people, in plain English: short
  sentences, the active voice, and one idea per paragraph (DOC-9).
- Conventions are not restated here: they link to the standard that holds
  them (DOC-1).
- Relative links resolve (DOC-10), and commands and file names match the
  repository.
