---
id: standards
name: Standards & ADRs Reviews
paths:
  - 'docs/standards/**'
  - 'docs/adr/**'
---

The `docs/standards/` and `docs/adr/` directories are the source of truth for conventions.

## Standards (`docs/standards/`)

- **Never edit copied standards**: The files in `docs/standards/<id>.md` are copies of upstream standards from famiglio/rede. Do not edit them directly (AG-8).
- **Record departures in `.local.md`**: If the project deviates from a standard, create `docs/standards/<id>.local.md` with the reason (AG-8).
- **Format**: Each standard follows the template: frontmatter, Decision, Why, Requirements, Adopt it, and Examples, Exceptions and Related when they are needed (DOC-2).
- **Requirement IDs**: Each requirement has an ID `<prefix><number>` and one level: `must`, `must not`, `should`, `should not`, `may` (DOC-3).
- **No renumbering**: A removed requirement leaves a gap (DOC-4).
- **Skills cite standards**: A skill names its source standard in `metadata.standard` and cites requirement IDs (DOC-5).
- **Relative links resolve**: `DOC-10`.

## ADRs (`docs/adr/`)

- **Naming**: `NNNN-short-title.md`, numbered in order (DOC-6).
- **Required sections**: Status, Date, Issue link, Context, Decision, Consequences, Alternatives considered (DOC-7).
- **Never rewrite accepted ADRs**: A new ADR supersedes it; both link to each other (DOC-8).
- **Status values**: `Proposed`, `Accepted`, `Superseded`, `Deprecated`.

## What to Watch For

- A standard copy edited instead of a `.local.md` departure (AG-8).
- An ADR decision rewritten instead of superseded (DOC-8).
- Missing requirement IDs or levels.
- Broken relative links.
