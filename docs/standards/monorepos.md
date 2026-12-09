---
id: monorepos
title: Monorepos
summary: A monorepo is a pnpm workspace with apps and packages that look the same, clear boundaries between them, and Turborepo to run and cache their scripts.
prefix: MR
labels: [monorepo, tooling]
skills: [bootstrap-monorepo]
status: draft
---

# Monorepos

## Decision

A Famiglio monorepo is a pnpm workspace with deployed apps in `apps/` and
installable packages in `packages/`. The root is private and holds only the
tools that run on the whole repository. Every package has the same scripts,
its own TypeScript configuration, tests and README, and Turborepo runs those
scripts in dependency order and caches the results. Published packages are
versioned with Changesets.

## Why

A monorepo turns a change that touches several packages into one pull
request. It stays easy to work in only when every package looks the same and
the boundaries are clear: an app that imports the source of another package
by a relative path, or a `shared` package that collects unrelated code, ties
everything together. Turborepo skips work whose inputs did not change, which
keeps CI fast as the repository grows, but only when each task declares what
it writes.

## Requirements

### Layout

- **MR-1** (must) Put deployed or run code in `apps/` and installable or
  published code in `packages/`, and name each folder after its package
  without the scope.
- **MR-2** (must) List the folders in `pnpm-workspace.yaml`, with one catalog
  for the versions that every package shares (DP-4).
- **MR-3** (must) Keep the root `package.json` private, with only the tools
  that run on the whole repository, installed with `pnpm add -D -w`.
- **MR-4** (must) Declare the dependencies of each package in its own
  `package.json`, never by relying on the root.

### Boundaries

- **MR-5** (must) Link internal packages with `workspace:*`, and import them
  by name through their `exports`, never by a relative path into their
  source.
- **MR-6** (must not) Let a package depend on an app, or create a dependency
  cycle.
- **MR-7** (must) Give every package the same scripts, such as `build`,
  `lint:types` and `test`, and its own `tsconfig.json`, tests and README.

### Tasks

- **MR-8** (must) Run the package scripts from the root through Turborepo,
  with `^build` for tasks that need their dependencies built.
- **MR-9** (must) List the files that each Turborepo task writes in
  `outputs`, use `[]` for a task that writes nothing, and turn off the cache
  for tasks that change source files.
- **MR-10** (must not) Fix a wrong cached result with `--force`. Fix the
  `inputs` or `outputs` of the task instead.
- **MR-11** (should) Version published packages with Changesets, with
  `fixed` for packages that always share a version, and the package names as
  commit scopes (CM-3).

## Adopt it

- Each package follows the [Node.js projects](./node-projects.md) standard.
- Version the published packages as the [releases](./releases.md) standard
  says.
- Agents follow the same steps as people, with the `bootstrap-monorepo`
  skill.

## Examples

```text
apps/       deployed or run, never installed by others: web, api, cli
packages/   installed by apps or published: ui, config, utils
```

`turbo.json`:

```json
{
  "$schema": "https://turborepo.dev/schema.json",
  "ui": "stream",
  "tasks": {
    "build": { "dependsOn": ["^build"], "outputs": ["dist/**"] },
    "lint:types": { "dependsOn": ["^build"] },
    "test": { "dependsOn": ["^build"], "outputs": [] },
    "lint:fix": { "cache": false }
  }
}
```

Breaks the standard: `import { Button } from '../../packages/ui/src'`
(MR-5), `vitest` installed only at the root and used by every package
(MR-4), and a `build` task without `outputs` (MR-9).

## Exceptions

A repository with one package is not a monorepo: it follows the Node.js
projects standard alone.

## Related

- [Node.js projects](./node-projects.md): what each package holds.
- [Dependencies](./dependencies.md): the catalog and `workspace:*`.
- [Releases](./releases.md): Changesets.
- [Commit messages](./commit-messages.md): package names as scopes.
