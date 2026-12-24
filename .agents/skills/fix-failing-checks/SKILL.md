---
name: fix-failing-checks
description: Runs the checks of a project, such as the linter, the format, the types, the tests and the build, and fixes each failure at its cause. Use when the user asks to run all the checks, to fix a lint, type, test or CI error, to make a red build green, or to see if the work is ready to commit. Not for writing new tests.
license: MIT
compatibility: Needs a shell that can run the checks of the project. Reads the results of CI with the GitHub CLI (gh).
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**)
---

# Fix failing checks

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read two standards in full: `quality-checks`, about the checks, and `testing`, about the tests. They have the rules, and these steps only say when to apply them. For each one:
   - If the project has `docs/standards/<standard>.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/<standard>.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/<standard>.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. Find the checks of the project: its instructions, such as `AGENTS.md` and `CONTRIBUTING.md`, the scripts of `package.json` or the same file of another language, and the workflows in `.github/workflows/`. Note which commands change files.

4. See what was changed before you start, so that you can tell your fixes from the work of the user:

   ```sh
   git status --short
   git diff
   ```

5. Run every check that changes no file, also when the first one fails, and write down each result. If the failure is in CI, read it there first, and then run the same command here:

   ```sh
   gh pr checks
   gh run view 123456 --log-failed
   ```

   If the user asked only for the results, give them, and stop here.

6. Take one failure at a time, and start with the one that can cause the others, such as a missing dependency or a type. Read the whole message and the code that it names, until you can say why it fails.

7. Decide what is wrong, before you change anything:
   - **The code**: fix it where the problem starts, and not where it shows.
   - **The test or the rule**: change it only if you can show that the expected behavior has changed, such as in the issue or in the documentation. If nothing shows it, ask the user.
   - **The computer**: a tool, a service or a variable is missing. Tell the user what is needed. Do not change the code to hide it.
   - **It was there before**: the check fails without the changes of the user too. Say so, and ask before you fix it: it is other work.

   Never turn off a rule, skip a test, add an ignore or loosen a type only to make a check pass.

8. For the format and the simple lint errors, use the fixer of the project, then read what it changed. Undo what it did to files that are not part of this work:

   ```sh
   git diff
   ```

9. Run the check again after each fix. If the same check still fails after three different tries, stop, and tell the user what you tried and what you learned.

10. When each one passes, run all the checks again from the start: a fix can break another check.

11. Tell the user the result of each check, what was wrong, what you changed, and which checks still fail or did not run, with the reason. Do not commit, unless the user asked for it.
