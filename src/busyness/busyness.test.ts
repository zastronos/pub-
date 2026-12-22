import { expect, it } from 'vitest';
import { note } from '../test/notes';
import { isFresh, levelName, noteAge } from './busyness';

const now = new Date('2026-12-21T21:00:00Z');
const noteFrom = (secondsAgo: number) =>
  note({ notedAt: new Date(now.getTime() - secondsAgo * 1000) });

it.each([
  // A phone with its clock a little slow.
  [-20, 'just now', true],
  [59, 'just now', true],
  [60, '1 min ago', true],
  [3599, '59 min ago', true],
  [3600, '1 hr ago', false],
  [7200, '2 hr ago', false],
])('calls a note from %i seconds ago "%s"', (seconds, age, fresh) => {
  expect(noteAge(noteFrom(seconds), now)).toBe(age);
  expect(isFresh(noteFrom(seconds), now)).toBe(fresh);
});

it('names the levels from dead to rammed', () => {
  expect(([0, 1, 2, 3] as const).map(levelName)).toEqual(['Dead', 'Quiet', 'Busy', 'Rammed']);
});
