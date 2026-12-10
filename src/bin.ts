#!/usr/bin/env node
/**
 * @file Executable entry point for the famiglio CLI. Reads `process.argv`,
 * writes to stdout and stderr, and sets `process.exitCode`.
 */

import { runMain } from './cli.js';

process.exitCode = runMain(process.argv.slice(2));
