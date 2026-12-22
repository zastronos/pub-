import type { Pub } from '../data/pubs';
import type { Price } from '../data/prices';
import type { PubFacts } from '../data/usePubFacts';

/** A made-up pub. Give it only the details a test is about. */
export function pub(details: Partial<Pub> & { id: string }): Pub {
  return {
    name: details.id,
    area: 'Town centre',
    address: '1 High Street',
    postcode: 'ML2 7AA',
    latitude: 55.77,
    longitude: -3.92,
    position_is_exact: true,
    ...details,
  };
}

/** A price that one person has just added, unless told otherwise. */
export function price(pence: number, details: Partial<Price> = {}): Price {
  return { pence, count: 1, latestPence: pence, notedAt: new Date(), ...details };
}

const notLoaded = { data: undefined, failed: false, refresh: () => Promise.resolve() };
export const noFacts: PubFacts = {
  prices: notLoaded,
  averages: notLoaded,
  notes: notLoaded,
  amenities: notLoaded,
  checkIns: notLoaded,
};
