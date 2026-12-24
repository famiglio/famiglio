---
name: write-commit
description: Writes Git commits that hold one change each, with a Conventional Commits message. Use when the user asks to commit, to save their work in Git or to split changes into commits, or when a Git hook or Commitlint refuses a commit.
license: MIT
compatibility: Needs Git. Checks the message with Commitlint when the project has it.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**)
---

# Write a commit

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read two standards in full: `git-commits`, about what goes into a commit, and `commit-messages`, about its message. They have the rules, and these steps only say when to apply them. For each one:
   - If the project has `docs/standards/<standard>.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/<standard>.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/<standard>.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. Read the instructions of the project, such as `AGENTS.md` and `CONTRIBUTING.md`, and its `commitlint.config.*`. Where they differ from the standards, follow the project.

4. See what changed, and which files were already staged:

   ```sh
   git status --short
   git diff
   git diff --cached
   ```

   Read the new files too: `git diff` does not show them.

5. Split the changes into logical changes. Do steps 6 to 9 for each one. If a change is not yours and the user did not ask for it, leave it out, and say so at the end.

6. Stage the files of this change by name. When one file holds two changes, stage only the right parts. `git add -p` needs a person, so give the parts to Git as a patch, which leaves the file itself as it is:

   ```sh
   git apply --cached - << 'EOF'
   <the patch, with only the parts of this change>
   EOF
   ```

7. Read what you are about to save. If it has a secret, a generated file or a forgotten test line, take it out and tell the user:

   ```sh
   git diff --cached
   ```

8. Write the message, and commit. Use one `-m` for the summary, and one for each paragraph that says why, if the summary is not enough:

   ```sh
   git commit -m "fix(menu): keep the menu open on scroll" -m "The scroll event also reached the page behind."
   ```

   If a hook refuses the commit, read its message, fix the cause, stage the fix and commit again.

9. Check that the commit has only the files of this change:

   ```sh
   git show --stat HEAD
   git status --short
   ```

10. Tell the user which commits you made, what you left out, and why. Push only if the user asked for it.
