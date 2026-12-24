---
name: configure-lefthook
description: Sets up Lefthook, so that Git checks and fixes the staged files before each commit, and checks the commit message, or changes the hooks that a project has. Use when the user asks to add, set up or change Git hooks, Lefthook, a pre-commit or a commit-msg hook, to check or format the code before each commit, or to move from Husky to Lefthook. Not for a commit that a hook refuses.
license: MIT
compatibility: Needs Git. The steps are for a project with a package.json, and say what changes in the others.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**) Read(/${CLAUDE_PLUGIN_ROOT}/skills/configure-lefthook/assets/**)
---

# Configure Lefthook

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read the `quality-checks` standard in full. It has the rules, and these steps only say when to apply them:
   - If the project has `docs/standards/quality-checks.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/quality-checks.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/quality-checks.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. See what the project has:

   ```sh
   git ls-files | grep -iE 'lefthook|husky|pre-commit-config|lint-staged|simple-git-hooks'
   git config --get core.hooksPath
   cat package.json
   ```

   If it uses another tool for the hooks, do not add a second one. Ask if the user wants to move to Lefthook. After a yes, move each of its jobs, then remove its files, its package, its `prepare` script and the `core.hooksPath` setting, because Git does not look at the hooks of Lefthook while it is there.

4. Choose the jobs from the tools that the project really has, such as ESLint, Prettier or Commitlint. Do not add a tool only for a hook. If the project has no tool for the commit messages, leave out `commit-msg`.

5. Install it with the package manager of the project, as a development dependency. With pnpm:

   ```sh
   pnpm add --save-dev lefthook
   ```

   pnpm stops because Lefthook has an install script. The script only runs `lefthook install`, and the `prepare` script of the next step does the same, so the project does not need to allow it. Say so in `pnpm-workspace.yaml`, and install again:

   ```yaml
   allowBuilds:
     lefthook: false # The prepare script installs the hooks.
   ```

   In a project without `package.json`, Lefthook must be installed on the computer, from its [guide](https://lefthook.dev/install/). Say in the setup guide that people run `lefthook install` once.

6. Add `lefthook install` to the `prepare` script, so that each installation sets the hooks. If there is a `prepare` script already, keep what it does.

7. Write `lefthook.yml` from the [template](assets/lefthook.yml), or add the missing jobs to the file that exists. Remove each job whose tool or lock file the project does not have, and write the commands as the project runs them. A job that changes files needs `stage_fixed: true`, and gets only `{staged_files}`. Do not run the tests or the types of the whole project here.

8. Install the hooks, and check the file:

   ```sh
   pnpm run prepare
   pnpm exec lefthook validate
   pnpm exec lefthook check-install
   ```

   Use `pnpm run prepare` here, because `pnpm install` can skip it when nothing has changed.

9. See the hooks work, in a temporary clone, and not in the work of the user. Stage a file with a wrong format, and commit it: the commit must have the corrected file. Then try a message that breaks the rules: the commit must fail. Clone does not copy what is not committed, so copy the changed files too.

10. See if CI runs the same checks on the whole project. If it does not, tell the user: a hook can be skipped, and CI cannot. If CI installs the dependencies, set `LEFTHOOK: 0` there.

11. Add the hooks to the setup guide, if it lists what happens at a commit. Then run the checks of the project, and tell the user what runs at each commit, what you tried, and what you removed.
