---
name: write-standard
description: Writes a standard, which is a short page of named rules with a reason and examples, or changes one that exists. Use when the user asks to write, add, change, split or remove a standard, a convention, a guideline or one of its rules, or to write down how the team does something. Not for checking code against a standard.
license: MIT
compatibility: Needs Git.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**)
---

# Write a standard

1. Find where the standard goes:
   - **In rede**, the project that has `standards/README.md` and `.claude-plugin/plugin.json`: in `standards/`.
   - **In another project**: in `docs/standards/`. There, a file with the same name as a standard of the plugin is an exact copy, and nobody edits it. To change one of its rules, write in `docs/standards/<standard>.local.md`, with the name of the rule, the change and the reason.

2. Read the format in `${CLAUDE_PLUGIN_ROOT}/standards/README.md`, from "Refer to a rule" to the end. It is in the plugin: the `standards/` folder is two levels above the folder of this skill. In rede, read `standards/README.md` of the repository. It has the rules for a standard, and these steps only say when to apply them.

3. Read the `documentation` standard for the language of the text, in the same folder. If the project has `docs/standards/documentation.md` or `docs/standards/documentation.local.md`, read them too: the project wins.

4. Look for the topic in the standards that exist, with a few different words. Each rule must be in one place only:

   ```sh
   grep -rniE "timeout|deadline" standards docs/standards
   ```

   If a standard covers the topic, change that one. If a rule of another standard says a part of it, link to it, and do not repeat it.

5. Find out what the team really does, before you write what it should do: read the code, the configuration and the history. Show the user where the practice is different from the rule that they ask for.

6. Agree on the rules with the user. Show a list with the name of each rule and what it asks, in one line. A standard is a decision of the team: do not add a rule that nobody asked for without saying so, and ask when you do not know the reason of one. If the user already gave the exact rules, go on.

7. Read one standard about a similar topic, to see the length and the tone. Then write the file. For each rule, check that:
   - someone can look at a piece of work, and say if it follows the rule,
   - the reason says what goes wrong without the rule,
   - the good and the bad example differ only in what the rule asks, and the good one really works. Run it when you can.

8. When you change a standard that exists, find who refers to its rules before you change or remove one, and correct those places too:

   ```sh
   grep -rn "short-lines" --include="*.md" --include="*.ts" --include="*.yaml" .
   ```

9. Add a new standard to the places that list them: the table in `README.md`, if the folder has one, `AGENTS.md`, and the configuration of the reviewers, such as `.coderabbit.yaml`.

10. See if the project follows the new rules. Do not correct the rest of the project in the same change: list what breaks them for the user, as separate work.

11. Run the checks of the project, such as `pnpm validate:standards` in rede, and see that the links work. Then tell the user which rules you wrote or changed, which ones you decided alone, and what does not follow them yet. Do not commit, unless the user asked for it.
