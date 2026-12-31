/**
 * @file Tests of the checks of project names and GitHub owners.
 */

import { describe, expect, it } from 'vitest';

import { UsageError } from '../../src/core/errors/usage-error.ts';
import { validateOwner } from '../../src/core/validate/validate-owner.ts';
import { validateProjectName } from '../../src/core/validate/validate-project-name.ts';

const USAGE = 'Usage: famiglio create <folder> [options]\n';

describe('validateProjectName', () => {
  it.each(['spellbook', 'my-app', 'app.js', 'a_b', '1st', 'a'.repeat(100)])(
    'accepts %s',
    (name) => {
      expect(validateProjectName(name, USAGE)).toBe(name);
    },
  );

  it.each([
    '',
    'My-App',
    '-app',
    '.app',
    '_app',
    'a b',
    'a/b',
    '..',
    'a'.repeat(101),
    'moon-',
    'moon.',
  ])('refuses "%s"', (name) => {
    expect(() => validateProjectName(name, USAGE)).toThrow(UsageError);
  });
});

describe('validateOwner', () => {
  it.each(['famiglio', 'DcDavidev', 'a-b-c', 'a1', 'a'.repeat(39)])(
    'accepts %s',
    (owner) => {
      expect(validateOwner(owner, USAGE)).toBe(owner);
    },
  );

  it.each(['', '-a', 'a-', 'a--b', 'a_b', 'a.b', 'a/b', 'a'.repeat(40)])(
    'refuses "%s"',
    (owner) => {
      expect(() => validateOwner(owner, USAGE)).toThrow(UsageError);
    },
  );
});
