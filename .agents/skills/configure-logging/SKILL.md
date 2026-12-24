---
name: configure-logging
description: Sets up one logger in a service, and writes or fixes its log calls, so that the logs are JSON lines that tools can search, without secrets or personal data. Use when the user asks to add logs or a logger to a service or an API, to replace console.log in it, to make its logs easy to search, to choose a log level, or to take a token, a password or an email out of the logs. Not for a command-line tool that prints its output for people, or for changing only how errors are handled.
license: MIT
compatibility: Needs a shell that can start the service. The example uses pino and Node.js.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**)
---

# Configure logging

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read the `logging` standard in full. It has the rules, and these steps only say when to apply them:
   - If the project has `docs/standards/logging.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/logging.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/logging.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. See if the program is a service. A command that people run, or a build script, writes plain text for them: do not give it a logger. If the project has both, change only the service.

4. Read how the service logs now: its logger and settings, the calls, and what its framework and its libraries log by themselves. Read the instructions of the project too, such as `AGENTS.md`. Search for the names of the files first, because a log call can have a secret in it. For Node.js:

   ```sh
   git grep --untracked -lE 'console\.(log|info|warn|error|debug)\(|process\.std(out|err)\.write' -- '*.[jt]s' '*.[cm][jt]s' '*.[jt]sx'
   git grep --untracked -lE 'pino|winston|bunyan|morgan|logger' -- '*.[jt]s' '*.[cm][jt]s' '*.[jt]sx' package.json
   ```

   Then open only the files that you will change. If a real secret is in the code, or in logs that were stored or shared, say so first: a change in the code cannot take it back. A new one must replace it, with the `replace-leaked-secret` skill if there is one. Never repeat the value.

5. Use the logger that the project has. If it has none, use pino in Node.js, or the usual structured logger of another language, and ask the user before you add the dependency. If the framework has its own logger, such as Fastify with pino, give it the same one, so that there are not two.

6. Write the logger in one module that the other files import. With pino, its default settings do not follow the standard: the level is a number, the time is not a text, and the message is in `msg`.

   ```ts
   import pino from 'pino';

   const privateFields = [
     'authorization',
     'cookie',
     'email',
     'password',
     'token',
   ];

   export const logger = pino({
     base: { service: 'orders' },
     formatters: { level: (level) => ({ level }) },
     messageKey: 'message',
     redact: privateFields.flatMap((field) => [
       field,
       `*.${field}`,
       `*.*.${field}`,
     ]),
     serializers: { err: pino.stdSerializers.errWithCause },
     timestamp: pino.stdTimeFunctions.isoTime,
   });
   ```

   In `redact`, each `*` is exactly one level: `*.password` finds neither `password` at the top nor `a.b.password`. The names must match the case too, such as `accessToken` and `set-cookie`, which needs `["set-cookie"]`. Three levels are only an example. Find the private fields of this project in its types, its database and its requests, and how deep each one is in the objects that the service logs. Then write a path for each depth that you find, or log only the fields that you need, so that the object is flat.

7. Give each request a child logger with its `trace_id`, and use that one in the handler. Take the ID from the `traceparent` header when it is valid, and create one when it is not: the header comes from outside.

   ```ts
   const log = logger.child({ trace_id: traceId });
   ```

8. Change the calls, one file at a time. For each one, choose the message, the fields and the level as the standard says, and delete the ones that only helped someone to find an old bug. Log an error only where it is handled, as an object, and take out the logs of the functions that throw it again. Redaction works on fields, and not on text: look for private data in the messages, in the URLs and in the messages of the errors.

9. Do not change what the service does. If an error is lost or hidden, tell the user, or use the `fix-error-handling` skill if there is one and the user agrees.

10. Check the real output. Start the service, and send it a request that works and one that fails, with a fake secret in each private place, such as the header, the body and the query:

    ```sh
    fake=fake-secret-123
    curl -s -H "Authorization: Bearer $fake" "http://localhost:3000/orders?token=$fake"
    ```

    In the output, each line must be one JSON object with the shared fields, the two requests must have different `trace_id` values, the error must appear once, with its stack and its cause, and `fake-secret-123` must not appear. Stop the service at the end.

11. If the project has tests, write one that logs a fake secret in each private field, at the deepest level where the service has it, and checks that it is not in the output. Then run the checks of the project, and the search of step 4 again: nothing must be left, except what you can explain.

12. Tell the user which module has the logger, which fields it hides, what you changed, and what you did not check. Do not commit, unless the user asked for it.
