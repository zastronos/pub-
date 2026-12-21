import { describe, expect, it } from 'vitest';
import { cheapestFirst, money, priceAge, readMoney } from './prices';
import { pub } from '../test/pubs';

describe('readMoney', () => {
  it.each([
    ['4', 400],
    ['4.2', 420],
    ['£4.05', 405],
    [' £ 3,79 ', 379],
    ['1', 100],
    ['15.00', 1500],
  ])('reads %j', (text, pence) => {
    expect(readMoney(text)).toBe(pence);
  });

  it.each(['', '£', 'four', '379', '4.205', '0.99', '15.01', '-4'])('turns down %j', (text) => {
    expect(readMoney(text)).toBeNull();
  });
});

it('writes money with two decimal places', () => {
  expect([400, 405, 1210].map(money)).toEqual(['£4.00', '£4.05', '£12.10']);
});

describe('priceAge', () => {
  const now = new Date(2026, 11, 21, 1, 0);

  it.each([
    [new Date(2026, 11, 21, 0, 30), 'today'],
    [new Date(2026, 11, 20, 23, 30), 'yesterday'],
    [new Date(2026, 11, 19, 12), '2 days ago'],
    [new Date(2026, 10, 21, 12), '30 days ago'],
    [new Date(2026, 9, 3, 12), '3 Oct 2026'],
    // A phone with its clock a little slow.
    [new Date(2026, 11, 22, 0, 1), 'today'],
  ])('of %s', (notedAt, age) => {
    expect(priceAge(notedAt, now)).toBe(age);
  });
});

it('puts the cheapest pubs first, with real prices before equal estimates', () => {
  const pubs = ['a', 'b', 'c', 'd', 'e'].map((id) => pub({ id }));
  const at = (pence: number) => ({ pence, notedAt: new Date() });
  const prices = new Map([
    ['b', at(450)],
    ['c', at(380)],
    ['d', at(450)],
    ['e', at(420)],
  ]);
  expect(cheapestFirst(pubs, prices).map(({ id }) => id)).toEqual(['c', 'e', 'a', 'b', 'd']);
});
