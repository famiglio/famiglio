---
name: write-tests
description: Writes tests of what the code does, with its edge cases and errors, and proves that they fail when the code is wrong. Use when the user asks to write, add or improve tests, to cover a function, a change or a bug fix with a test, or to find out what is not tested. Not for only running the tests, or repairing ones that fail.
license: MIT
compatibility: Needs a shell that can run the tests of the project.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**)
---

# Write tests

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read the `testing` standard in full. It has the rules for the tests, and these steps only say when to apply them:
   - If the project has `docs/standards/testing.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/testing.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/testing.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. Read the instructions of the project, such as `AGENTS.md` and `CONTRIBUTING.md`, its test command, and one or two tests that are near the code. Use the same tool, the same folders and the same style. If the project has no tests, use the test tool that comes with the language, or ask the user before you add a dependency.

4. Find what to test. If the user did not name the code, use the changes that are not on the base branch yet:

   ```sh
   git status --short
   git diff origin/main
   ```

5. Run the tests that exist, before you change anything. If some fail already, tell the user, and do not mix them with your work.

6. Read the code, and who calls it. Find out what it should do from its callers, the documentation, the types and the issue, and not only from the code: the code can be wrong. Write a list of the cases: the normal ones, the limits, the unusual input and the errors. Leave out the ones that a test covers already.

7. Write the tests. If the code is hard to test, for example because it reads the clock, make the smallest change that lets a test set that value, and tell the user.

8. Run the new tests. When one fails, find out which side is wrong:
   - **The test is wrong**: correct the test.
   - **The code is wrong**: you found a bug. Do not change the test to accept it. Fix the code if the user asked for that. If not, keep the test out of the change, and show the user the input, the result and what you expected.
   - **You cannot tell**: ask the user what the code should do.

9. Prove that each test can fail. In a temporary copy of the project, break the code on purpose in the place that the test covers, run the test, and see it fail. For a bug fix, run the test there without the fix. If the project does not run in a copy, break the real file, and undo only your own edit: `git restore` would also delete the work of the user. A test that still passes checks nothing: correct it.

10. Run all the tests and the other checks of the project. Then see that only the files that you meant to change are different, and that no test left a file behind:

    ```sh
    git status --short
    git diff
    ```

11. Tell the user which cases the tests cover, which ones they do not and why, the bugs that you found, and the checks that ran. Do not commit, unless the user asked for it.
