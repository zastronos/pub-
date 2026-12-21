import { describe, expect, it } from 'vitest';
import { inviteLink, readCode } from './invite';

describe('readCode', () => {
  it.each([
    ['a code', 'start2'],
    ['capitals and spaces', ' STA RT2 '],
    ['the part of the address after the #', '#start2'],
    ['a whole link', 'https://zastronos.github.io/pub-/#start2'],
    [
      'a message with the link at the end',
      'Join me tonight https://zastronos.github.io/pub-/#start2',
    ],
  ])('reads %s', (_, text) => {
    expect(readCode(text)).toBe('start2');
  });

  it.each([
    ['nothing', ''],
    ['too few characters', 'start'],
    ['too many characters', 'start22'],
    ['a letter that codes never use', 'start1'],
    ['a link with no code', 'https://zastronos.github.io/pub-/'],
  ])('refuses %s', (_, text) => {
    expect(readCode(text)).toBeNull();
  });
});

it('makes a link that gives the same code back', () => {
  expect(readCode(inviteLink('start2'))).toBe('start2');
});
