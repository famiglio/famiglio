---
name: fix-error-handling
description: Finds the errors that a module or an API loses, hides or shows to the wrong people, and fixes them one at a time, each with a test. Use when the user asks to improve, check or harden the error handling, to fix an empty catch or an error without its cause, or because a failure passes in silence, a command fails with exit code 0, or an API answers 200 for an error, or with a stack trace or SQL. Not for a test, a lint or a CI check that fails, or for changing only the logs.
license: MIT
compatibility: Needs a shell that can run the tests of the project.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**)
---

# Fix error handling

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read the `error-handling` standard in full. It has the rules, and these steps only say when to apply them:
   - If the project has `docs/standards/error-handling.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/error-handling.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/error-handling.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. Read the instructions of the project, such as `AGENTS.md`, the module that the user named, who calls it, and its tests. If the user named nothing in a large project, ask where to start.

4. Run the tests and the other checks before you change anything. If some fail already, tell the user, and do not mix them with your work.

5. Find the problems. A search finds only the easy ones, such as these in JavaScript and TypeScript:

   ```sh
   git grep --untracked -nE "catch *(\([^)]*\))? *\{ *\}|\.catch\( *\(\w*\) *=> *(\{ *\}|null|undefined)|throw +['\"\`]|process\.exit\(" -- '*.[jt]s' '*.[cm][jt]s' '*.[jt]sx'
   ```

   Then read each `catch`, each `throw`, each promise that nobody waits for, and each error handler. For each one, ask: who sees this error, with which cause, and how many times? In an API, look at the handler for errors, the one for unknown routes, and what the framework answers without them.

6. Show the user the list before you change the code, with the worst first: errors that lose data or hide a failure, then what leaks, then the rest. For each one, say what happens today, and what would happen. If the user asked only for a check, stop here.

7. Ask first when a fix changes what callers get, such as a status, the form of an answer or the type of an error: other programs can depend on it. Also ask when you cannot tell if an error is hidden on purpose. If the code ignores one error for a good reason, keep it, check that it is that one, and write why.

8. Fix one problem at a time:
   1. Write a test that shows the problem through the public function or the API, and see it fail.
   2. Make the smallest change that fixes it, where the error starts or is handled, and not in every function between them.
   3. Run the tests again. If one that passed now fails, find out if it checked the old mistake, and ask the user before you change it.

   If the user asked for commits, make one for each fix.

9. For an API, put the answer of the errors in one handler, with the statuses and the form that the standard asks for. If the API follows another published format, such as GraphQL, use the errors of that format. An answer has only a text that you wrote for the people who use the API. Never copy `error.message` into it if you do not know where the error comes from: it can have SQL, a path or a value of another user.

10. For a command, let the error reach the top, and make it fail there in the way of its language. In Node.js, set `process.exitCode = 1`: `process.exit()` can stop the program before it has written everything. In Go, only `main` calls `os.Exit(1)`, because it skips each `defer`.

11. Check the real result, and not only the tests. For an API, send it a request that fails for each kind of error, and one for a route that does not exist, and read the status, the `Content-Type` and the body. For a command, start it as its users do, with an input that makes it fail, and print its exit code. Read the message too: it must come from the program, because a wrong path to the program also gives an exit code that is not 0. Here the command is `pnpm start`, and the route and the file do not exist:

    ```sh
    curl -si http://localhost:3000/does-not-exist
    pnpm start missing-file.json
    echo "exit code: $?"
    ```

12. Run all the checks of the project, and read the diff: what worked before must still work in the same way. Then tell the user what you fixed and the test of each fix, what callers will see that is different, what you left and why, and what you did not check. Do not commit, unless the user asked for it.
