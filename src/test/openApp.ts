import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement } from 'react';
import { beforeEach, vi } from 'vitest';
import { App } from '../app/App';
import * as membership from '../data/membership';
import type { Membership } from '../data/membership';

/** The database calls. A test file that uses this has to `vi.mock('../data/membership')` itself. */
export const server = vi.mocked(membership);

// Everything works unless a test says otherwise.
beforeEach(() => {
  vi.resetAllMocks();
  server.joinNight.mockResolvedValue('joined');
  for (const change of ['startNight', 'leaveNight', 'rename', 'deleteAccount', 'markUsed'] as const)
    server[change].mockResolvedValue(undefined);
});

const ann = { id: 'ann', name: 'Ann' };
const bob = { id: 'bob', name: 'Bob' };
const night = {
  code: 'start2',
  endsAt: new Date('2026-12-22T06:00:00Z'),
  isMine: true,
  people: [bob, ann],
};

export const onANight: Membership = { me: ann, night };
export const onSomeoneElsesNight: Membership = { me: ann, night: { ...night, isMine: false } };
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
