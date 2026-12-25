/**
 * @file Tests of the greeting.
 */

import { describe, expect, it } from 'vitest';

import { greet } from './greet.ts';

describe('greet', () => {
  it('greets a person by name', () => {
    expect(greet('Luna')).toBe('Hello, Luna!');
  });

  it.each([undefined, '', '  '])('greets the world for %j', (name) => {
    expect(greet(name)).toBe('Hello, world!');
  });
});
