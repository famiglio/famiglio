---
id: decision-records
name: Architecture decision records
paths:
  - 'docs/adr/**'
---

Check each ADR against `docs/standards/documentation.md` (DOC-6 to DOC-8, DOC-10):

- The file is named `NNNN-short-title.md`, and the number is the next one in
  order, with no gaps or duplicates.
- The heading is `# ADR NNNN: <title>`, followed by the list of **Status**,
  **Date**, **Issue** (a link to the GitHub issue) and **Related** (optional).
- The status is `Proposed`, `Accepted`, `Deprecated` or `Superseded`. A
  superseded ADR links to the ADR that replaces it, and the new ADR links
  back.
- The sections are Context, Decision, Consequences and Alternatives
  considered, in that order.
- The decision of an accepted ADR is never rewritten. Flag any change to it
  and ask for a new ADR that supersedes it. Fixing a typo or a link is fine.
- Context explains the problem without arguing for the decision.
  Alternatives considered gives the reason each option was rejected.
- Relative links resolve.
