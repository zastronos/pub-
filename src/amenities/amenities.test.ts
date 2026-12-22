import { expect, it } from 'vitest';
import { choicesFor, tidyName } from './amenities';
import { USUAL } from './constants';

const amenities = new Map([
  [
    'bar-6',
    [
      { name: 'Food', isSpecial: true },
      { name: 'Jukebox', isSpecial: false },
    ],
  ],
  [
    'king-lud',
    [
      { name: 'Quiz night', isSpecial: true },
      { name: 'jukebox', isSpecial: false },
    ],
  ],
]);

it('offers the usual ones and any that friends have added, but not specials', () => {
  expect(choicesFor('king-lud', amenities)).toEqual([...USUAL, 'Jukebox']);
  expect(choicesFor('bar-6', amenities)).toEqual([
    ...USUAL.filter((name) => name !== 'Food'),
    'Jukebox',
  ]);
});

it('tidies what someone typed', () => {
  expect(tidyName('  pool   TABLE ', USUAL)).toBe('Pool table');
  expect(tidyName(' Free  jukebox', USUAL)).toBe('Free jukebox');
});
