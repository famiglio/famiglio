/**
 * @file Tests the public greeting API.
 */

import { describe, expect, it } from 'vitest';

import { greet } from '../src/index.js';

describe('greet', () => {
  it('returns a greeting for the supplied name', () => {
    expect(greet('Ada')).toBe('Hello, Ada!');
  });

  it('preserves whitespace in the supplied name', () => {
    expect(greet(' Ada ')).toBe('Hello,  Ada !');
  });

  it('accepts an empty name', () => {
    expect(greet('')).toBe('Hello, !');
  });
});
