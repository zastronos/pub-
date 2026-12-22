import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement } from 'react';
import { beforeEach, vi } from 'vitest';
import { App } from '../app/App';
import * as membership from '../data/membership';
import type { Membership } from '../data/membership';
import { loadAmenities } from '../data/amenities';
import { loadCheckIns } from '../data/checkIns';
import { loadFavourites } from '../data/favourites';
import { loadAverages, loadNotes } from '../data/notes';
import { loadPrices } from '../data/prices';
import { loadPubs } from '../data/pubs';
import { loadVote } from '../data/votes';
import { pub } from './pubs';

/** The database calls. A test file that uses this has to `vi.mock` it, `data/amenities`, `data/checkIns`, `data/favourites`, `data/notes`, `data/prices`, `data/pubs` and `data/votes`. */
export const server = vi.mocked(membership);

export const signInCode = 'ann#2212-K7QM9X';

// Everything works unless a test says otherwise.
beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  server.makeSignInCode.mockResolvedValue(signInCode);
  server.signInWithCode.mockResolvedValue('signed_in');
  vi.mocked(loadPubs).mockResolvedValue([
    pub({ id: 'bar-6', name: 'Bar 6', address: '6 Hill Street', postcode: 'ML2 7AT' }),
    pub({ id: 'king-lud', name: 'King Lud', area: 'Craigneuk', position_is_exact: false }),
  ]);
  vi.mocked(loadAmenities).mockResolvedValue(new Map());
  vi.mocked(loadCheckIns).mockResolvedValue([]);
  vi.mocked(loadFavourites).mockResolvedValue([]);
  vi.mocked(loadAverages).mockResolvedValue([]);
  vi.mocked(loadNotes).mockResolvedValue(new Map());
  vi.mocked(loadVote).mockResolvedValue(null);
  vi.mocked(loadPrices).mockResolvedValue(new Map());
  server.joinNight.mockResolvedValue('joined');
  server.startNight.mockResolvedValue('started');
  server.startFirstNight.mockResolvedValue('started');
  for (const change of ['leaveNight', 'rename', 'deleteAccount', 'markUsed'] as const)
    server[change].mockResolvedValue(undefined);
});

const ann = { id: 'ann', name: 'Ann' };
const bob = { id: 'bob', name: 'Bob' };
const night = {
  code: 'start2',
  endsAt: new Date('2026-12-22T06:00:00Z'),
  isMine: true,
  isMyCall: true,
  people: [bob, ann],
};

export const onANight: Membership = { me: ann, night };
export const onSomeoneElsesNight: Membership = {
  me: ann,
  night: { ...night, isMine: false, isMyCall: false },
};
export const noNight: Membership = { me: ann, night: null };

/** Opens the app as whoever the server says, or null for someone who has not joined. */
export async function openApp(answer: Membership | null, hash = '') {
  history.replaceState(null, '', `/pub-/${hash}`);
  server.loadMembership.mockResolvedValue(answer);
  const user = userEvent.setup();
  render(createElement(App));
  await act(async () => {});
  return user;
}

export const findHeading = (name: string) => screen.findByRole('heading', { name });
export const button = (name: string) => screen.getByRole('button', { name });
