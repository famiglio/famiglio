---
name: write-github-workflow
description: Writes a GitHub Actions workflow that runs the checks, the tests or another task of the project, with safe permissions and pinned actions, or adds a job to one. Use when the user asks to add, set up or write a workflow, CI or a GitHub Action, to run the tests, the lint or a script on each pull request or on a schedule, or to check the titles of the pull requests. Not for checking how safe the workflows are, or for repairing a run that fails.
license: MIT
compatibility: Needs Git and the GitHub CLI (gh), to find the versions of the actions.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**) Read(/${CLAUDE_PLUGIN_ROOT}/skills/write-github-workflow/assets/**)
---

# Write a GitHub workflow

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read the standards `workflows` and `quality-checks` in full. They have the rules, and these steps only say when to apply them. For each one:
   - If the project has `docs/standards/<standard>.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/<standard>.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/<standard>.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. Read what the project has: the scripts of its manifest, its lock file, the files with the versions of its tools, and all its workflows. If a workflow does the task already, or a part of it, change that one. Use the same actions and the same shape as the others.

4. Run each command on this computer before you put it in the workflow. A workflow only repeats what works here. If a script that the task needs does not exist, do not invent one: say what is missing, and ask. If a command fails, tell the user: the workflow would fail in the same way.

5. Choose the name of the file, the trigger and the permissions, as the standard says. Say to yourself what an unknown person could do with a pull request: the workflow must give them nothing more than a place to run their own code. If the task publishes or deploys, or needs a secret, it needs its own workflow and an environment: ask the user which environment, and who approves.

6. Write the file. For the checks of a project, start from the [template](assets/check-code-quality.yml), and keep only the steps that the project can run. For another language, change the setup and the installation, and keep the rest. The installation must fail if the lock file is old, such as with `pnpm install --frozen-lockfile`, `npm ci`, `uv sync --locked` or `cargo build --locked`.

7. Pin each action. Find its last version, then the commit of that version. Never write a SHA from memory, or copy one from a web page:

   ```sh
   gh api repos/actions/checkout/releases/latest --jq .tag_name
   gh api repos/actions/checkout/commits/v7.0.1 --jq .sha
   ```

   Take an action only from who makes the tool, or from GitHub. If a command of one line does the same, use the command. If `gh` does not work, take the SHA from another workflow of the project, or ask. Do not leave a tag in its place.

8. Check the file with the tools that are installed, and read it once more from the first line:

   ```sh
   actionlint
   zizmor --offline .github/workflows
   ```

   If they are missing, say so.

9. A workflow is proved only when it has run on GitHub. If the user wants a pull request, open it, and read the result:

   ```sh
   gh pr checks --watch
   ```

   Otherwise say that it has not run yet. Never say that it passes after only reading it.

10. Tell the user what the workflow does and when it starts, the name of its job, and what is left to do on GitHub. A check stops a merge only when the ruleset of the branch requires it: if the project has one, say that its name must be added, after the first run.
