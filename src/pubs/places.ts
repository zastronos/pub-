import type { Pub } from '../data/pubs';

export interface Spot {
  latitude: number;
  longitude: number;
  pubs: Pub[];
}

/** Groups pubs that share a position, because one pin would hide the other. */
export function spots(pubs: Pub[]): Spot[] {
  const byPosition = new Map<string, Spot>();
  for (const pub of pubs) {
    const { latitude, longitude } = pub;
    const key = `${latitude},${longitude}`;
    const spot = byPosition.get(key) ?? { latitude, longitude, pubs: [] };
    spot.pubs.push(pub);
    byPosition.set(key, spot);
  }
  return [...byPosition.values()];
}

/** The pubs in whichever area has the most of them. */
export function mainArea(pubs: Pub[]): Pub[] {
  const areas = pubs.map(({ area }) => pubs.filter((pub) => pub.area === area));
  return areas.reduce((most, area) => (area.length > most.length ? area : most), []);
}

/** Opens Apple Maps on an iPhone, and its website elsewhere. */
export function mapsLink({ name, address, postcode }: Pub): string {
  return `https://maps.apple.com/?${new URLSearchParams({ q: `${name}, ${address}, ${postcode}` })}`;
}
