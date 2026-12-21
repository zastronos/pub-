import { expect, it } from 'vitest';
import { pub } from '../test/pubs';
import { mainArea, mapsLink, spots } from './places';

it('puts pubs at the same position on one spot', () => {
  const corrigans = pub({ id: 'corrigans' });
  const melody = pub({ id: 'melody' });
  const kingLud = pub({ id: 'king-lud', latitude: 55.78 });
  expect(spots([corrigans, kingLud, melody])).toEqual([
    { latitude: 55.77, longitude: -3.92, pubs: [corrigans, melody] },
    { latitude: 55.78, longitude: -3.92, pubs: [kingLud] },
  ]);
});

it('finds the area with the most pubs', () => {
  const bar6 = pub({ id: 'bar-6' });
  const imperial = pub({ id: 'imperial' });
  const kingLud = pub({ id: 'king-lud', area: 'Craigneuk' });
  expect(mainArea([kingLud, bar6, imperial])).toEqual([bar6, imperial]);
  expect(mainArea([])).toEqual([]);
});

it('makes a Maps link that copes with an & in the name', () => {
  const link = new URL(mapsLink(pub({ id: 'horse-and-anchor', name: 'Horse & Anchor' })));
  expect(link.host).toBe('maps.apple.com');
  expect(link.searchParams.get('q')).toBe('Horse & Anchor, 1 High Street, ML2 7AA');
});
