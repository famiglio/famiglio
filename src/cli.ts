#!/usr/bin/env node
/**
 * @file Entry point of the `famiglio` command: it runs the command line, and
 *   sets the exit code.
 */

import { main } from './main.ts';

process.exitCode = await main(process.argv.slice(2), {
  stdin: process.stdin,
  stdout: process.stdout,
  stderr: process.stderr,
  env: process.env,
  cwd: process.cwd(),
});
