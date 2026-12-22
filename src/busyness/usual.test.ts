import { describe, expect, it } from 'vitest';
import type { Average } from '../data/notes';
import { note } from '../test/notes';
import { levelName } from './busyness';
import { busyLine, slotAt, usualAt, usualNow } from './usual';

const usually = (pubId: string, at: string, averages?: Average[]) => {
  const usual = usualNow(pubId, averages, new Date(at));
  return usual && levelName(usual.level);
};

describe('slotAt', () => {
  it.each([
    ['2026-12-21T11:00Z', { day: 1, band: 'day' }],
    ['2026-12-27T17:00Z', { day: 7, band: 'evening' }],
    // Half past midnight belongs to the night before.
    ['2026-12-26T00:30Z', { day: 5, band: 'late' }],
    ['2026-12-28T00:30Z', { day: 7, band: 'late' }],
    // 7pm UTC is 8pm in Wishaw in summer.
    ['2026-07-01T19:00Z', { day: 3, band: 'night' }],
    ['2026-12-26T01:00Z', undefined],
    ['2026-12-26T10:59Z', undefined],
  ])('at %s', (at, slot) => {
    expect(slotAt(new Date(at))).toEqual(slot);
  });
});

describe('the guide', () => {
  it.each([
    ['Friday at 8pm', '2026-12-25T20:00Z', 'Rammed', 'Busy'],
    ['Saturday at 11pm', '2026-12-26T23:59Z', 'Rammed', 'Busy'],
    ['Friday at 5pm', '2026-12-25T17:00Z', 'Busy', 'Quiet'],
    ['after midnight on Saturday', '2026-12-27T00:30Z', 'Busy', 'Quiet'],
    ['Sunday at 9pm', '2026-12-27T21:00Z', 'Busy', 'Quiet'],
    ['Friday at 4pm', '2026-12-25T16:59Z', 'Quiet', 'Dead'],
    ['Monday at 9pm', '2026-12-21T21:00Z', 'Quiet', 'Dead'],
    ['4am', '2026-12-26T04:00Z', undefined, undefined],
  ])('on %s', (_, at, popular, other) => {
    for (const id of ['wishaw-malt', 'commercial-hotel', 'girdwoods'])
      expect(usually(id, at)).toBe(popular);
    expect(usually('bar-6', at)).toBe(other);
  });

  it('gives way to an average for the same pub, day and time', () => {
    const averages: Average[] = [{ pubId: 'bar-6', day: 1, band: 'night', level: 3 }];
    expect(usualAt('bar-6', { day: 1, band: 'night' }, averages)).toEqual({
      level: 3,
      isAverage: true,
    });
    for (const [pubId, day, band] of [
      ['melody', 1, 'night'],
      ['bar-6', 2, 'night'],
      ['bar-6', 1, 'day'],
    ] as const)
      expect(usualAt(pubId, { day, band }, averages)).toEqual({ level: 0, isAverage: false });
  });
});

describe('busyLine', () => {
  const usual = { level: 2, isAverage: false } as const;

  it('goes by a note before what is usual', () => {
    expect(busyLine(note({ level: 0 }), usual)).toBe('Dead, just now');
    expect(busyLine(note({ people: 3 }), usual)).toBe('Busy (3 people), just now');
    expect(busyLine(undefined, usual)).toBe('Usually busy');
    expect(busyLine(undefined, undefined)).toBe('');
  });
});
