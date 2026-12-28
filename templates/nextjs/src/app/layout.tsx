/**
 * @file The layout of every page.
 */

import type { ReactElement, ReactNode } from 'react';

import type { Metadata } from 'next';

/**
 * The title that the browser shows.
 */
export const metadata: Metadata = {
  title: '{{name}}',
};

/**
 * Puts the page in the document.
 * @param props - The properties of the layout.
 * @param props.children - The page.
 * @returns The whole document.
 */
export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
