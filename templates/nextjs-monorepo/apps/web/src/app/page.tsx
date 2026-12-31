/**
 * @file The home page.
 */

import type { ReactElement } from 'react';

import { greet } from '@{{name}}/greeting';

/**
 * Shows a greeting. Replace it with the first page of the app.
 * @returns The home page.
 */
export default function HomePage(): ReactElement {
  return (
    <main>
      <h1>{greet()}</h1>
    </main>
  );
}
