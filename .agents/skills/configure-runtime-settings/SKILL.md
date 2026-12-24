---
name: configure-runtime-settings
description: Adds or renames the settings of a program, such as environment variables, with one module that reads them all when it starts and stops if one is missing or wrong. Use when the user asks to add an env var, a flag or a setting, even only one, to rename or check one, to put the configuration in one place, to stop building once for each environment or asking for NODE_ENV, or because the program starts and then fails as a variable is missing or wrong. Not for encrypting or sharing an .env file, for a secret that has leaked, or for the settings of a tool such as ESLint.
license: MIT
compatibility: Needs a shell that can start the program. The examples use Node.js.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**)
---

# Configure runtime settings

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read two standards in full: `runtime-configuration`, about the settings, and `secrets`, about the ones that must stay private and `.env.example`. They have the rules, and these steps only say when to apply them. For each one:
   - If the project has `docs/standards/<standard>.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/<standard>.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/<standard>.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. Find where the program reads its settings, and where it asks for the name of the environment. These searches for Node.js print only the names, and not the rest of the line, because a secret can be next to them:

   ```sh
   git grep --untracked -noE 'process\.env(\.[A-Za-z0-9_]+|\[[^]]*\])?|import\.meta\.env(\.[A-Za-z0-9_]+)?|dotenv' -- '*.[jt]s' '*.[cm][jt]s' '*.[jt]sx' package.json
   git grep --untracked -noE 'NODE_ENV|APP_ENV|isProd|build:(staging|production)'
   ```

   Look for addresses, limits and keys that are written in the code too. If a real secret is there, it has leaked to everyone who can read the project: say so first, without its value, and use the `replace-leaked-secret` skill if there is one.

4. Find where each variable is set or listed: `.env.example`, the documentation, the workflows, the `Dockerfile` and the files of the servers. Never open an `.env` file or print a variable. Read only the names, with a program that knows the format: a secret of several lines can have a line that looks like a name. For Node.js:

   ```sh
   node -e "console.log(Object.keys(require('node:util').parseEnv(require('node:fs').readFileSync('.env', 'utf8'))).join('\n'))"
   ```

5. Make a list of the settings: name, type, limits, if it is a secret, if it is needed, and its default. A default that is in the code today, such as `?? 'dev-token'`, tells you what is a secret without one tomorrow. If you cannot tell if a setting is needed, or what a wrong value should do, ask the user.

6. Write the module, or add the setting to the one that exists. Use the schema library that the project has. Do not add one for a few settings, and ask before you add one for many. For each setting:
   - An empty text counts as missing.
   - Refuse what you cannot convert. `Number('')` is 0, `parseInt('80abc')` is 80, and the text `"false"` counts as true.
   - Collect all the problems, and report them together, so that people do not fix them one at a time.
   - Leave the value out of the message when it is a secret. The address of a database has a password inside, so it is one. Read what the schema library prints too.

   Export one object that nobody can change, such as with `Object.freeze`.

7. Import the module first where the program starts, before anything opens a port or a connection. If a problem stops it, print only the message, and end with an exit code that is not 0.

8. Replace each other read with the module, and each question about the name of the environment with a setting for that behavior, such as `SEND_EMAILS`. Keep what each environment does today, and tell the user which new variable each one needs, and its value: without it, the next release does not start.

   If you rename a variable, the servers still have the old name. Ask the user if both must work for some time.

9. Write each variable in `.env.example`, with a comment and an empty or fake value, and in each place of step 4 that you can change. Do not change the settings of a server or of GitHub: give the user the names to set.

10. Test the module with its own values, and not with the ones of the computer: everything right, one missing, one wrong, and a wrong secret whose value must not be in the message.

11. Check the real program. Start it without a variable that it needs, and then with a wrong one. It must stop at once, name each one, and print no secret:

    ```sh
    env -i PATH="$PATH" PORT=http API_TOKEN=fake-secret node src/index.js
    echo "exit code: $?"
    ```

    Then start it with fake values that are right, run the checks of the project, and do the searches of step 3 again: only the module reads the environment.

12. Tell the user which settings there are, which ones are new or have another name, what they must set before the next release and where, and what you did not check. Do not commit, unless the user asked for it.
