---
id: scripts
name: Scripts
paths:
  - 'scripts/**'
---

The scripts are TypeScript that Node.js runs directly, without a build step,
and follow `docs/standards/javascript.md`, `docs/standards/typescript.md` and
`docs/standards/error-handling.md`:

- Use only syntax that Node.js strips at run time: no enums, no namespaces,
  no parameter properties (TS-5). Import local files with their `.ts`
  extension (JS-2).
- Every module starts with an `@file` JSDoc comment (JS-5), and exported
  functions and types have JSDoc without repeated types (JS-8, TS-9), as
  `@famiglio/eslint-plugin` requires.
- Catch blocks treat errors as `unknown`, narrow before use (EH-2), and
  command-line entry points write a clear message to `stderr` and set
  `process.exitCode = 1` instead of calling `process.exit(1)` (EH-6).
