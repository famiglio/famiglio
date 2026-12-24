---
name: configure-renovate
description: Sets up Renovate, so that it opens pull requests that update the dependencies and the GitHub Actions, with a delay, groups and titles that pass the checks, or changes its configuration. Use when the user asks to add, set up, change or fix Renovate or renovate.json, to get automatic updates of the dependencies, to have fewer update pull requests, or to move from Dependabot updates. Not for checking or merging an update.
license: MIT
compatibility: Needs Git. Checking the configuration needs Node.js and the network.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**) Read(/${CLAUDE_PLUGIN_ROOT}/skills/configure-renovate/assets/**)
---

# Configure Renovate

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read the `dependencies` standard in full. It has the rules, and these steps only say when to apply them:
   - If the project has `docs/standards/dependencies.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/dependencies.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/dependencies.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. Find the configuration that exists, and the other tools that open updates:

   ```sh
   git ls-files | grep -iE 'renovate|dependabot'
   grep -n '"renovate"' package.json
   ```

   Renovate reads only the first file that it finds, so the project must have one. If there are more, merge them into `.github/renovate.json5`, and keep each rule of the project with its reason. If Dependabot opens version updates too, ask before you remove its file: with two tools, each update comes twice. The security alerts of Dependabot are a setting on GitHub, and can stay.

4. Collect what decides the settings:
   - The package managers, the languages and the workflows of the project: each one needs its own rules, or none.
   - The delay of the package manager, such as `minimumReleaseAge` in `pnpm-workspace.yaml`, which is in minutes, or one day if it is not there. Renovate must wait longer, or it proposes versions that cannot be installed.
   - The rules for the commit messages and the titles, in the configuration of Commitlint: which types, which scopes and how long.
   - The versions that the project holds back, and why.

5. Write `.github/renovate.json5` from the [template](assets/renovate.json5), or add to the file that exists only what is missing. Remove each part that has nothing to do with the project, such as the rules for Node.js in a Python project. Each rule needs a `description` that says why it is there. Do not turn on `automerge`, unless the user asks for it, and never for major updates.

6. Check the file with the validator of Renovate. It downloads Renovate, which is large, so tell the user first:

   ```sh
   pnpm --allow-build=re2 dlx --package renovate renovate-config-validator --strict --no-global .github/renovate.json5
   ```

   `re2` is how Renovate reads regular expressions. Without its install script, the validator accepts some that Renovate refuses. If the user does not want to run it, use the same command without `--allow-build=re2`, and say what it does not check. If a setting has a new name, use the new one.

7. Try the titles that Renovate will write with the checks of the project, if there are some, such as:

   ```sh
   echo "build: update eslint to v10.18.0" | pnpm exec commitlint
   ```

8. Renovate works only if its [app](https://github.com/apps/renovate) can see the repository. Look for signs of it, such as an issue with the name "Dependency Dashboard" or a pull request from `renovate[bot]`. If there are none, ask the user to install it: do not change the apps of an account yourself.

9. Run the checks of the project. Then tell the user when the updates come, how they are grouped, what stays by hand, and what is left to do on GitHub. Say that Renovate reads the file only from the default branch, so nothing changes before the merge.
