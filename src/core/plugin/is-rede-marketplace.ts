/**
 * @file Tells the marketplace of rede from another one with the same name.
 */

import { isRecord } from '../json/is-record.ts';
import { REPOSITORY } from './plugin-names.ts';

/**
 * Checks that a marketplace is the one of rede.
 * @param marketplace - The entry of the settings.
 * @returns True for the repository of rede.
 */
export function isRedeMarketplace(marketplace: unknown): boolean {
  const source = isRecord(marketplace) ? marketplace['source'] : undefined;

  return (
    isRecord(source) &&
    source['source'] === 'github' &&
    source['repo'] === REPOSITORY
  );
}
