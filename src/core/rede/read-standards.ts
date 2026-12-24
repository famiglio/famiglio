/**
 * @file Reads the standards from a copy of rede, and checks each one.
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { resolveInside } from '../files/resolve-inside.ts';
import { isRecord } from '../json/is-record.ts';
import { isTextList } from '../json/is-text-list.ts';
import { hashText } from './hash-text.ts';
import type { Standard } from './rede.ts';
import { wrongRede } from './wrong-rede.ts';

const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const TITLE = /^[^\n\r[\]]+$/;

/**
 * Reads the index of the standards and their files.
 * @param folder - The folder with a copy of rede.
 * @returns The standards, with a text that matches its hash.
 */
export async function readStandards(folder: string): Promise<Standard[]> {
  // 1. Read the list of the standards.
  const index: unknown = JSON.parse(
    await readFile(path.join(folder, 'standards/index.json'), 'utf8'),
  );
  const entries = isRecord(index) ? index['standards'] : undefined;

  if (!Array.isArray(entries) || entries.length === 0) {
    throw wrongRede('the index has no standards');
  }

  const standards: Standard[] = [];

  for (const entry of entries as unknown[]) {
    // 2. Check each field. The name becomes a path, and the title goes in
    // AGENTS.md, so neither can have dangerous characters.
    const { name, title, appliesTo, sha256 } = isRecord(entry) ? entry : {};

    if (
      typeof name !== 'string' ||
      typeof title !== 'string' ||
      typeof sha256 !== 'string' ||
      !NAME.test(name) ||
      !TITLE.test(title) ||
      !isTextList(appliesTo)
    ) {
      throw wrongRede('the index has a standard with a wrong or missing field');
    }

    // 3. Read the text, with the same line endings on every system.
    const file = resolveInside(folder, `standards/${name}.md`);
    const source = await readFile(file, 'utf8');
    const text = source.replaceAll('\r\n', '\n');

    // 4. The hash shows that the file is the one in the list.
    if (hashText(text) !== sha256) {
      throw wrongRede(`the text of ${name} does not match its hash`);
    }

    standards.push({ name, title, appliesTo, sha256, text });
  }

  return standards;
}
