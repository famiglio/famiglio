/**
 * @file Tests of the list of the standards in `AGENTS.md`.
 */

import { describe, expect, it } from 'vitest';

import type { Standard } from '../../src/core/rede/rede.ts';
import { listInAgents } from '../../src/core/standards/list-in-agents.ts';

const standard = (name: string, title: string): Standard => ({
  name,
  title,
  appliesTo: ['all'],
  sha256: '',
  text: '',
});
const SECRETS = standard('secrets', 'Secrets');
const LINE = '- [Secrets](docs/standards/secrets.md), from rede 2.0.0';

describe('listInAgents', () => {
  it('starts a new file with a title and the section', () => {
    const text = listInAgents('', [SECRETS], '2.0.0');

    expect(text).toMatch(/^# Instructions for AI agents\n\n## Standards\n\n/);
    expect(text.endsWith(`\n\n${LINE}\n`)).toBe(true);
  });

  it('adds the section at the end, and keeps the rest', () => {
    const text = listInAgents('# App\n\nHello.\n', [SECRETS], '2.0.0');

    expect(text.startsWith('# App\n\nHello.\n\n## Standards\n\n')).toBe(true);
  });

  it('uses a section that has no list yet', () => {
    expect(
      listInAgents(
        '# App\n\n## Standards\n\nOurs.\n\n## End\n',
        [SECRETS],
        '2.0.0',
      ),
    ).toBe(`# App\n\n## Standards\n\nOurs.\n\n${LINE}\n\n## End\n`);
  });

  it('changes the version of a line, and adds the others after the last one', () => {
    const before =
      '- [My secrets](docs/standards/secrets.md), from rede 1.0.0\n- [Go](docs/standards/go.md)\n\nEnd.\n';

    expect(
      listInAgents(before, [SECRETS, standard('rust', 'Rust')], '2.0.0'),
    ).toBe(
      '- [My secrets](docs/standards/secrets.md), from rede 2.0.0\n- [Go](docs/standards/go.md)\n- [Rust](docs/standards/rust.md), from rede 2.0.0\n\nEnd.\n',
    );
  });

  it('keeps the line endings of Windows', () => {
    const text = listInAgents('# App\r\n\r\nHello.\r\n', [SECRETS], '2.0.0');

    expect(text.replaceAll('\r\n', '')).not.toContain('\n');
  });
});
