/**
 * @file Tests of the home page.
 */

import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it } from 'vitest';

import HomePage from './page.tsx';

describe('HomePage', () => {
  it('shows the greeting of the package', () => {
    expect(renderToStaticMarkup(<HomePage />)).toContain(
      '<h1>Hello, world!</h1>',
    );
  });
});
