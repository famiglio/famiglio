---
name: install-standards
description: Installs the Famiglio standards that the user chooses in docs/standards/ of a project, or updates the ones that are there, and keeps the changes of the project. Use when the user asks to install, add, adopt or update the Famiglio or rede standards, or asks which of them, or which version, the project has.
license: MIT
compatibility: Needs a shell with cp and diff.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**) Read(/${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json) Read(/${CLAUDE_PLUGIN_ROOT}/.antigravity-plugin/plugin.json) Read(/${CLAUDE_PLUGIN_ROOT}/plugin.json)
---

# Install the standards

In a project, `docs/standards/` has two kinds of files:

- `<standard>.md` is an exact copy of a standard of the plugin. Nobody edits it, so an update can replace it.
- `<standard>.local.md` has the changes of the project to that standard, and wins over it. It belongs to the project: never delete or replace it.

The list of the standards in `AGENTS.md` says from which version of rede each copy comes.

## Steps

1. Read the list of the standards in `${CLAUDE_PLUGIN_ROOT}/standards/README.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill. Read the `version` of the plugin too, in `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`, or in `${CLAUDE_PLUGIN_ROOT}/.antigravity-plugin/plugin.json` or `${CLAUDE_PLUGIN_ROOT}/plugin.json` if that file is missing.

2. See what the project has. Work in its main folder:

   ```sh
   git status --short docs/standards AGENTS.md
   ls docs/standards
   ```

   Read the list of the standards in `AGENTS.md`, if there is one, for the version of each copy. A copy without a version comes from an older `install-standards`: its version is unknown, so do not guess it.

   If the user only asked what is installed, compare each copy with the one of the plugin, as in step 5. Give the version of each one, say which are different from the plugin and the version of the plugin, and stop here.

3. Let the user choose the standards. If they already named them, or asked to update the installed ones, use those. If not, show the list, suggest the ones that fit the project, and wait for the answer. Never choose for them.

4. Look for links from the chosen standards to other ones, such as a link to `secrets.md`. Tell the user which of those are not installed, and offer to add them: without them, the links do not work. Do not add them by yourself.

5. Compare each chosen standard that is already in the project with the one of the plugin:

   ```sh
   diff docs/standards/git-commits.md "${CLAUDE_PLUGIN_ROOT}/standards/git-commits.md"
   ```

   A difference is either an older version of the standard, or an edit of the project. The text alone does not say which, because a new version can also rewrite or remove lines. Look at the history, and then at the newest commit that `git log` lists, here `1a2b3c4`:

   ```sh
   git rev-parse --is-shallow-repository
   git status --short docs/standards/git-commits.md
   git log --follow --oneline -- docs/standards/git-commits.md
   git show 1a2b3c4 -- docs/standards/git-commits.md AGENTS.md
   ```

   - **Nobody edited it** if the file has no changes outside a commit, and its last commit is the one that added it, or one that also changed its version in `AGENTS.md`. Replace it without a question: the old text stays in Git.
   - **It can be an edit** in every other case: a later commit, changes that are not committed, a file that Git does not have, a shallow repository, or text that clearly speaks of this project. Do not replace the file yet: show the difference to the user, and offer to move it to `docs/standards/git-commits.local.md`. If that file exists, add to it.

   Decide for each file alone: one that needs an answer does not stop the others.

6. Copy the standards, one by one, without changing them. Do not copy `README.md`:

   ```sh
   mkdir -p docs/standards
   cp "${CLAUDE_PLUGIN_ROOT}/standards/git-commits.md" docs/standards/git-commits.md
   ```

7. Tell every agent about them. In `AGENTS.md`, add this section, or update its list. After each standard, write the version of the plugin that you read in step 1. Change it only for the chosen standards that are now the same as the ones of the plugin: the others keep what they had. Keep the rest of the file as it is. If there is no `AGENTS.md`, create it with only this section:

   ```md
   ## Standards

   Read the standard that covers your work. If `docs/standards/` also has a `<standard>.local.md` file, read it too: it has the changes of this project, and wins.

   - [Git commits](docs/standards/git-commits.md), from rede 0.13.1
   ```

8. Check that each copy is the same as the one of the plugin, and that no `.local.md` file changed by mistake:

   ```sh
   cmp docs/standards/git-commits.md "${CLAUDE_PLUGIN_ROOT}/standards/git-commits.md"
   git status --short docs/standards AGENTS.md
   ```

9. Tell the user what you installed, what you updated and from which version to which, and what you left as it was. When a `.local.md` file changes a rule that the new version no longer has, say so. To change a rule, they write it in `docs/standards/<standard>.local.md`, with the name of the rule and the reason:

   ```md
   # Git commits: changes of this project

   ## `one-change-per-commit`

   A commit can also update the lock file. **Why:** our release tool needs both together.
   ```

   Do not commit, unless the user asked for it.
