import type { Pub } from '../data/pubs';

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
