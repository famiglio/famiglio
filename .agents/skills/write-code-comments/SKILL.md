---
name: write-code-comments
description: Writes the comments in the source files of a project, such as the header of each file and the JSDoc, the docstrings or the doc comments of its functions and types, and corrects the ones that are wrong, without changing the code. Use when the user asks to document or comment the code, a file or a function, to add JSDoc or docstrings, to explain what a file is for, or because the linter reports a missing @file, JSDoc or docstring. Not for the README, the guides or other pages, or for writing down a decision.
license: MIT
compatibility: Needs Git and a shell that can run the linter of the project.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**)
---

# Write code comments

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read the standards of the languages that you will comment, in full: `javascript` for JavaScript and TypeScript, with `typescript` for TypeScript, and `python`, `go` or `rust`. They have the rules, and these steps only say when to apply them. For each one:
   - If the project has `docs/standards/<standard>.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/<standard>.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/<standard>.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. Read the instructions of the project, such as `AGENTS.md`, the rules of its linter about comments, and two files that have good comments. Use the same language, form and length.

4. See what was changed before you start, and run the linter, so that you can tell your work from the rest:

   ```sh
   git status --short
   git diff
   ```

5. Find what to comment. If the user named a function or a type, comment only that one, and leave the rest of its file as it is. Otherwise use the files that the user named, or the ones that the linter reports. If that is the whole of a large project, say how many files there are, and ask where to start. Leave out the generated files and the code of others.

6. Read each file and who uses it, before you write about it. A comment says what the code does today. If the name, an old comment and the code do not agree, do not choose one in silence: tell the user, because it can be a bug.

7. If you comment whole files, write the header of each one: why it exists, in a sentence that its name does not already say. Then add only what a reader cannot see and must know:
   - what happens when the file is imported or run, such as a connection that opens or a file that changes;
   - the environment variables that it reads, and which ones it needs.

   The header comes after a shebang, which must stay on the first line. In Python it is the docstring of the module.

8. Write the comment of what you chose in step 5. In a whole file, that is each function, class and type that the standard asks for. Write it in the form of its language:

   | Language               | Form                                                                   |
   | ---------------------- | ---------------------------------------------------------------------- |
   | JavaScript, TypeScript | `/** ... */` with `@param` and `@returns`. Types only in JavaScript    |
   | Python                 | A docstring, in the style that the project or its linter uses          |
   | Go                     | `// Name ...` right above it, as a sentence that starts with the name  |
   | Rust                   | `///` above it, and `//!` for the file, with `# Errors` and `# Panics` |

   Say what the types do not: the unit, the limits, what an empty or missing value means, which errors it throws, and what it changes outside. Leave out `@returns` when nothing comes back.

9. Inside a function, write a comment only for a reason that the code cannot show, such as a limit of another system. Delete the comments that repeat the line below them, and code that is commented out only if the user agrees.

10. Do not touch the comments that tools read, such as `eslint-disable`, `@ts-expect-error`, `# type: ignore`, `//go:build`, `# noqa` and the notices of a license.

11. Check that only comments changed. Read the whole diff, and not a filtered one: a line that starts with `*` can be a comment, or a part of a calculation.

    ```sh
    git diff
    ```

    Each line that changed must be inside a comment or a docstring, or be one of the earlier changes of the user. Leave each line of code as it was, its spaces included. `git diff` does not show new files.

    If a comment is hard to write because the code is confusing, do not change the code. Put it in your last message.

12. Run the linter, the types and the tests of the project. Never turn off a rule to make it pass. Then tell the user which files have new comments, which names or behaviors are confusing or look wrong, and which files are left. Do not commit, unless the user asked for it.
