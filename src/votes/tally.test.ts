import { expect, it } from 'vitest';
import { pub } from '../test/pubs';
import { leaders, suggestions } from './tally';

const option = (pubId: string, votes: number) => ({
  pubId,
  voters: Array.from({ length: votes }, (_, n) => ({ id: `${n}`, name: `${n}`, isMe: false })),
});

it('suggests the four cheapest pubs, with the busiest first when prices match', () => {
  const pubs = ['a', 'b', 'c', 'd', 'e'].map((id) => pub({ id }));
  const notedAt = new Date();
  const prices = new Map([
    ['b', { pence: 390, notedAt }],
    ['c', { pence: 500, notedAt }],
  ]);
  const note = { level: 2, people: 1, latestLevel: 2, source: 'there', notedAt } as const;
  const notes = new Map([['e', { ...note, authorId: null }]]);
  expect(suggestions(pubs, prices, notes).map(({ id }) => id)).toEqual(['b', 'e', 'a', 'd']);
});

it('finds the pubs with the most votes', () => {
  expect(leaders([option('a', 1), option('b', 3), option('c', 0)])).toEqual(['b']);
  expect(leaders([option('a', 2), option('b', 2), option('c', 1)])).toEqual(['a', 'b']);
  expect(leaders([option('a', 0), option('b', 0)])).toEqual([]);
  expect(leaders([])).toEqual([]);
});
