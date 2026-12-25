/**
 * @file Compares one copy of a standard with the latest one, and with the
 *   record of what famiglio wrote.
 */

import { hashText } from '../rede/hash-text.ts';
import type { Standard } from '../rede/rede.ts';
import type { Recorded } from '../standards/recorded.ts';
import { STANDARDS_FOLDER } from '../standards/standards-paths.ts';
import type { Finding } from './finding.ts';

/**
 * What is known about one standard of the project.
 */
export interface StandardCopy {
  /**
   * The name, such as `git-commits`.
   */
  name: string;
  /**
   * The text of the copy, or undefined when the file is missing.
   */
  text: string | undefined;
  /**
   * The original text: what famiglio wrote, or what the version in `AGENTS.md`
   * has. It is undefined when nobody knows it.
   */
  recorded: Recorded | undefined;
  /**
   * The latest one, or undefined when rede does not have it.
   */
  newest: Standard | undefined;
  /**
   * The latest version of rede.
   */
  redeVersion: string;
}

/**
 * Describes one standard, with the way to fix it.
 * @param copy - What is known about it.
 * @returns The finding, or undefined for a page of the project itself, which
 *   is not a copy of rede.
 */
export function describeStandard(copy: StandardCopy): Finding | undefined {
  const { name, text, recorded, newest, redeVersion } = copy;
  const file = `${STANDARDS_FOLDER}/${name}.md`;
  const base = { part: 'standards', name } as const;

  // rede does not have it: it was removed there, or it was never a copy.
  if (newest === undefined) {
    return recorded === undefined
      ? undefined
      : {
          ...base,
          status: 'old',
          message: `rede ${redeVersion} does not have this standard any more.`,
          fix: `Delete ${file}, and its line in AGENTS.md.`,
        };
  }

  if (text === undefined) {
    return {
      ...base,
      status: 'missing',
      message: `${file} is missing.`,
      fix: `famiglio add standards ${name}`,
    };
  }

  const currentHash = hashText(text);

  // The same text as the latest one: all is well, whoever wrote it.
  if (currentHash === newest.sha256) {
    return {
      ...base,
      status: 'ok',
      message: `It is the one of rede ${redeVersion}.`,
      fix: null,
    };
  }

  // The same text as the original: nobody edited it, so it is only old.
  if (currentHash === recorded?.sha256) {
    return {
      ...base,
      status: 'old',
      message: `It comes from rede ${recorded.version}, and the latest is ${redeVersion}.`,
      fix: 'famiglio update standards',
    };
  }

  // Another text: somebody edited it, or famiglio cannot know.
  return {
    ...base,
    status: 'edited',
    message:
      recorded === undefined
        ? `famiglio did not write this copy, and it is not the one of rede ${redeVersion}: it is old, or somebody edited it.`
        : 'Somebody edited this copy.',
    fix: `Move the changes to ${STANDARDS_FOLDER}/${name}.local.md, then run famiglio add standards ${name} --force`,
  };
}
