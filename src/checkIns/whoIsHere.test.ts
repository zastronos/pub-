import { expect, it } from 'vitest';
import { whoIsHere } from './whoIsHere';

const at = (pubId: string, ...names: string[]) =>
  names.map((name) => ({ personId: name, name, isMe: name === 'Ann', pubId }));

it.each([
  [[], null],
  [['Ann'], 'You are here'],
  [['Bob'], 'Bob is here'],
  [['Ann', 'Bob'], 'You and Bob are here'],
  [['Bob', 'Cat', 'Dan'], 'Bob, Cat and Dan are here'],
])('says who is at a pub: %j', (names, text) => {
  expect(whoIsHere('bar-6', [...at('bar-6', ...names), ...at('king-lud', 'Eve')])).toBe(text);
});
