---
id: github-workflows
name: GitHub workflows and rulesets
paths:
  - '.github/workflows/**'
  - '.github/rulesets/**'
---

Workflows run with the permissions of the repository. Check them against these standards:

- [Continuous integration](../../docs/standards/continuous-integration.md) for the workflows.
- [Branch protection](../../docs/standards/branch-protection.md) for the ruleset.
- [Naming](../../docs/standards/naming.md) for the workflow files and the job names (NM-16 to NM-19).

Also check that:

- The required checks in `.github/rulesets/protect-default-branch.json` are the job names that run on every pull request. `pnpm sync:config:ruleset` writes the file.
- A pull request that renames or removes a required job says that an administrator removes the old check from the live ruleset first, as the README explains.
