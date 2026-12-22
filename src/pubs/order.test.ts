import { describe, expect, it } from 'vitest';
import type { Level, Note } from '../data/notes';
import type { Price } from '../data/prices';
import { pub } from '../test/pubs';
import { busiestFirst, cheapestFirst, type Arranged } from './order';

const pubs = ['a', 'b', 'c', 'd', 'e'].map((id) => pub({ id }));
const ids = ({ pubs, best }: Arranged) => [pubs, best].map((list) => list.map(({ id }) => id));

describe('cheapestFirst', () => {
  const prices = (all: Record<string, number>) =>
    new Map<string, Price>(
      Object.entries(all).map(([id, pence]) => [id, { pence, notedAt: new Date() }]),
    );

  it('puts real prices before equal estimates', () => {
    const arranged = cheapestFirst(pubs, prices({ b: 450, c: 380, d: 450, e: 420 }));
    expect(ids(arranged)).toEqual([['c', 'e', 'a', 'b', 'd'], ['c']]);
  });

  it('picks out every pub with the lowest price', () => {
    expect(ids(cheapestFirst(pubs, prices({ b: 380, d: 380 })))[1]).toEqual(['b', 'd']);
  });

  it('picks out none when an estimate comes first', () => {
    expect(ids(cheapestFirst(pubs, prices({ b: 450 })))[1]).toEqual([]);
  });
});

describe('busiestFirst', () => {
  const now = new Date('2026-12-21T21:00:00Z');
  const notes = (all: Record<string, [Level, number]>) =>
    new Map<string, Note>(
      Object.entries(all).map(([id, [level, minutes]]) => [
        id,
        {
          level,
          people: 1,
          latestLevel: level,
          source: 'there',
          notedAt: new Date(now.getTime() - minutes * 60_000),
          authorId: null,
        },
      ]),
    );

  it('puts the last hour before older notes, and pubs without one last', () => {
    const arranged = busiestFirst(
      pubs,
      notes({ b: [3, 90], c: [2, 30], d: [2, 5], e: [0, 1] }),
      [],
      now,
    );
    expect(ids(arranged)).toEqual([['d', 'c', 'e', 'b', 'a'], ['d']]);
  });

  it('picks out none when nowhere is busy, or nobody has said so lately', () => {
    expect(ids(busiestFirst(pubs, notes({ b: [1, 5] }), [], now))[1]).toEqual([]);
    expect(ids(busiestFirst(pubs, notes({ b: [3, 61] }), [], now))[1]).toEqual([]);
  });

  it('puts the usual level below every note, and never calls it the busiest', () => {
    const averages = [
      { pubId: 'c', day: 1, band: 'night', level: 3 },
      { pubId: 'd', day: 1, band: 'night', level: 1 },
    ] as const;
    const arranged = busiestFirst(pubs, notes({ e: [0, 90] }), [...averages], now);
    expect(ids(arranged)).toEqual([['e', 'c', 'd', 'a', 'b'], []]);
  });
});
