/**
 * @file Writes the standards of rede in a project: the copies in
 *   `docs/standards/`, their list in `AGENTS.md`, and the record that tells an
 *   old copy from one that somebody edited. It never touches the
 *   `*.local.md` files, which belong to the project.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { Problem } from './errors.ts';
import { resolveInside } from './files.ts';
import { hashText, isRecord, type Rede, type Standard } from './rede.ts';

/**
 * The record of the standards that famiglio wrote.
 */
export const REDE_RECORD = '.config/famiglio/rede.json';

/**
 * The folder of the copies.
 */
const FOLDER = 'docs/standards';

const LIST_LINE = /^- \[[^\]]*\]\(docs\/standards\/([a-z0-9-]+)\.md\)/;
const LINK = /\]\(([a-z0-9-]+)\.md(?:#[^)]*)?\)/g;

/**
 * What the record says about one standard.
 */
interface Recorded {
  /**
   * The version of rede that the copy comes from.
   */
  version: string;
  /**
   * The hash of the copy, as famiglio wrote it.
   */
  sha256: string;
}

/**
 * What happened to each standard, by name.
 */
export interface AddResult {
  /**
   * The new copies.
   */
  added: string[];
  /**
   * The copies that had another text.
   */
  updated: string[];
  /**
   * The copies that were the same.
   */
  unchanged: string[];
  /**
   * The copies that somebody edited, which stay as they are.
   */
  kept: string[];
  /**
   * The standards that the copies link to, and that the project does not have.
   */
  missingLinks: string[];
}

/**
 * Writes the chosen standards in a project. A second run with the same version
 * changes no file.
 * @param project - The folder of the project.
 * @param rede - The version of rede, with all its standards.
 * @param chosen - The standards to write.
 * @param shouldForce - True to replace the copies that somebody edited.
 * @returns What happened to each standard.
 */
export async function addStandards(
  project: string,
  rede: Rede,
  chosen: readonly Standard[],
  shouldForce: boolean,
): Promise<AddResult> {
  const record = await readRecord(project);
  const result: AddResult = {
    added: [],
    updated: [],
    unchanged: [],
    kept: [],
    missingLinks: [],
  };
  const written: Standard[] = [];

  for (const standard of chosen) {
    const { name, text, sha256 } = standard;
    const file = resolveInside(project, `${FOLDER}/${name}.md`);
    const current = await readText(file);
    const currentHash = current === undefined ? undefined : hashText(current);

    if (currentHash === sha256) {
      result.unchanged.push(name);
    } else if (
      shouldForce ||
      currentHash === undefined ||
      currentHash === record.get(name)?.sha256
    ) {
      await writeText(file, text);
      (current === undefined ? result.added : result.updated).push(name);
    } else {
      result.kept.push(name);
      continue;
    }

    record.set(name, { version: rede.version, sha256 });
    written.push(standard);
  }

  if (written.length > 0) {
    const agents = resolveInside(project, 'AGENTS.md');
    const text = await readText(agents);

    await writeIfChanged(
      agents,
      text,
      listInAgents(text ?? '', written, rede.version),
    );
    await writeRecord(project, record);
  }

  result.missingLinks = await missingLinks(project, rede, written);

  return result;
}

/**
 * Adds the standards to the list in `AGENTS.md`, or changes their version
 * there. The rest of the file stays as it is.
 * @param text - The text of the file, or an empty text for a new one.
 * @param standards - The standards to list.
 * @param version - The version of rede that they come from.
 * @returns The new text of the file.
 */
export function listInAgents(
  text: string,
  standards: readonly Standard[],
  version: string,
): string {
  const newLine = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.trimEnd().split(/\r?\n/);
  const missing: string[] = [];

  for (const { name, title } of standards) {
    const index = lines.findIndex((line) => LIST_LINE.exec(line)?.[1] === name);

    if (index === -1) {
      missing.push(`- [${title}](${FOLDER}/${name}.md), from rede ${version}`);
    } else {
      const line = (lines[index] ?? '').replace(/, from rede \S+$/, '');

      lines[index] = `${line}, from rede ${version}`;
    }
  }

  if (missing.length > 0) {
    const last = lines.findLastIndex((line) => LIST_LINE.test(line));

    if (last === -1) {
      insertSection(lines, missing);
    } else {
      lines.splice(last + 1, 0, ...missing);
    }
  }

  return `${lines.join(newLine)}${newLine}`;
}

/**
 * Puts the first list in the "Standards" section, or in a new section at the
 * end.
 * @param lines - The lines of the file, which change.
 * @param items - The lines of the list.
 */
function insertSection(lines: string[], items: readonly string[]): void {
  const heading = lines.findIndex((line) => /^## Standards\s*$/.test(line));

  if (heading === -1) {
    if (lines.length === 1 && lines[0] === '') {
      lines[0] = '# Instructions for AI agents';
    }

    lines.push(
      '',
      '## Standards',
      '',
      `Read the standard that covers your work. If \`${FOLDER}/\` also has a \`<standard>.local.md\` file, read it too: it has the changes of this project, and wins.`,
      '',
      ...items,
    );

    return;
  }

  const next = lines.findIndex(
    (line, index) => index > heading && /^#{1,2} /.test(line),
  );
  let end = next === -1 ? lines.length : next;

  while (lines[end - 1]?.trim() === '') {
    end -= 1;
  }

  lines.splice(end, 0, '', ...items);
}

/**
 * Finds the links that lead to a standard that the project does not have.
 * @param project - The folder of the project.
 * @param rede - The version of rede, to know which names are standards.
 * @param standards - The copies to look in.
 * @returns The names, in the order of the alphabet.
 */
async function missingLinks(
  project: string,
  rede: Rede,
  standards: readonly Standard[],
): Promise<string[]> {
  const linked = new Set(
    standards.flatMap(({ text }) =>
      Array.from(text.matchAll(LINK), (match) => match[1]),
    ),
  );
  const missing: string[] = [];

  for (const { name } of rede.standards) {
    const file = resolveInside(project, `${FOLDER}/${name}.md`);

    if (linked.has(name) && (await readText(file)) === undefined) {
      missing.push(name);
    }
  }

  return missing;
}

/**
 * Reads the record of the standards.
 * @param project - The folder of the project.
 * @returns What it says, by name. It is empty without a record.
 * @throws {Problem} When the record is not one of famiglio.
 */
async function readRecord(project: string): Promise<Map<string, Recorded>> {
  const text = await readText(resolveInside(project, REDE_RECORD));
  const record = new Map<string, Recorded>();

  if (text === undefined) {
    return record;
  }

  try {
    const data: unknown = JSON.parse(text);

    if (
      !isRecord(data) ||
      data['version'] !== 1 ||
      !isRecord(data['standards'])
    ) {
      throw new Error('It has another format.');
    }

    const entries = Object.entries(data['standards']);

    for (const [name, entry] of entries) {
      const { version, sha256 } = isRecord(entry) ? entry : {};

      if (typeof version !== 'string' || typeof sha256 !== 'string') {
        throw new TypeError(`The entry of ${name} is wrong.`);
      }

      record.set(name, { version, sha256 });
    }
  } catch (error) {
    throw new Problem({
      what: `famiglio cannot read ${REDE_RECORD}.`,
      why: error instanceof Error ? error.message : String(error),
      next: 'Update famiglio, or restore the file from Git.',
      cause: error,
    });
  }

  return record;
}

/**
 * Writes the record of the standards, in the order of their names.
 * @param project - The folder of the project.
 * @param record - What to write.
 */
async function writeRecord(
  project: string,
  record: ReadonlyMap<string, Recorded>,
): Promise<void> {
  const file = resolveInside(project, REDE_RECORD);
  const entries = [...record].toSorted(([a], [b]) => a.localeCompare(b));
  const data = { version: 1, standards: Object.fromEntries(entries) };

  await writeIfChanged(
    file,
    await readText(file),
    `${JSON.stringify(data, undefined, 2)}\n`,
  );
}

/**
 * Reads a file that can be missing.
 * @param file - The absolute path of the file.
 * @returns Its text, or undefined when there is no file.
 */
async function readText(file: string): Promise<string | undefined> {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    // Errors of node:fs carry the code of the system call.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined;
    }

    throw error;
  }
}

/**
 * Writes a file only when its text changes.
 * @param file - The absolute path of the file.
 * @param current - The text that it has now, if any.
 * @param text - The text to write.
 */
async function writeIfChanged(
  file: string,
  current: string | undefined,
  text: string,
): Promise<void> {
  if (current !== text) {
    await writeText(file, text);
  }
}

/**
 * Writes a file, and its folders.
 * @param file - The absolute path of the file.
 * @param text - The text to write.
 */
async function writeText(file: string, text: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, text);
}
