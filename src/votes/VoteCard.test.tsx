import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { links } from '../app/route';
import type { Membership } from '../data/membership';
import { loadPrices } from '../data/prices';
import * as votes from '../data/votes';
import type { Vote } from '../data/votes';
import { button, findHeading, onANight, onSomeoneElsesNight, openApp } from '../test/openApp';

vi.mock('../data/membership');
vi.mock('../data/amenities');
vi.mock('../data/checkIns');
vi.mock('../data/favourites');
vi.mock('../data/notes');
vi.mock('../data/prices');
vi.mock('../data/pubs');
vi.mock('../data/votes');

const server = vi.mocked(votes);
const ann = { id: 'ann', name: 'Ann', isMe: true };
const bob = { id: 'bob', name: 'Bob', isMe: false };

/** Stands in for the server's vote. */
let vote: Vote | null;

/** An open vote between Bar 6 and King Lud, with these people voting for each. */
const between = (bar6: (typeof ann)[], kingLud: (typeof ann)[]): Vote => ({
  winnerId: null,
  options: [
    { pubId: 'bar-6', voters: bar6 },
    { pubId: 'king-lud', voters: kingLud },
  ],
});

beforeEach(() => {
  vote = null;
  server.loadVote.mockImplementation(() => Promise.resolve(vote));
  server.closeVote.mockImplementation((winnerId) => {
    vote = { winnerId, options: vote?.options ?? [] };
    return Promise.resolve(true);
  });
});

async function openVote(membership: Membership = onANight) {
  const user = await openApp(membership, links.night);
  expect(await findHeading('Where tonight?')).toBeVisible();
  return user;
}

describe('a vote', () => {
  it('starts with the cheapest pubs', async () => {
    const price = { pence: 390, notedAt: new Date() };
    vi.mocked(loadPrices).mockResolvedValue(new Map([['king-lud', price]]));
    server.startVote.mockImplementation(() => {
      vote = between([], []);
      return Promise.resolve(true);
    });
    const user = await openVote();
    await user.click(button('Start a vote'));
    expect(server.startVote).toHaveBeenCalledWith(['king-lud', 'bar-6']);
    expect(screen.getByRole('button', { name: /^0\s*votes\s*Bar 6/ })).toBeVisible();
    expect(button('Close the vote')).toBeDisabled();
  });

  it('cannot start before the prices are in', async () => {
    vi.mocked(loadPrices).mockRejectedValue(new Error('offline'));
    await openVote();
    expect(button('Start a vote')).toBeDisabled();
  });

  it('takes a vote, and takes it back', async () => {
    vote = between([bob], []);
    server.castVote.mockImplementation((pubId) => {
      vote = between([bob], pubId ? [ann] : []);
      return Promise.resolve(true);
    });
    const user = await openVote();
    await user.click(screen.getByRole('button', { name: /King Lud/ }));
    expect(server.castVote).toHaveBeenLastCalledWith('king-lud');
    const mine = screen.getByRole('button', { name: /^1\s*vote\s*King Lud.*You/ });
    expect(mine).toHaveAttribute('aria-pressed', 'true');
    await user.click(mine);
    expect(server.castVote).toHaveBeenLastCalledWith(null);
  });

  it('can have another pub added', async () => {
    vote = { winnerId: null, options: [{ pubId: 'bar-6', voters: [] }] };
    server.suggestPub.mockResolvedValue(true);
    const user = await openVote();
    await user.selectOptions(screen.getByLabelText('Add another pub'), 'King Lud');
    expect(server.suggestPub).toHaveBeenCalledWith('king-lud');
  });

  it('explains when it closed a moment ago', async () => {
    vote = between([], []);
    server.castVote.mockResolvedValue(false);
    const user = await openVote();
    await user.click(screen.getByRole('button', { name: /Bar 6/ }));
    expect(screen.getByText(/the vote has changed/)).toBeVisible();
  });

  it('says when it cannot load', async () => {
    server.loadVote.mockRejectedValue(new Error('offline'));
    await openVote();
    expect(screen.getByText('The vote could not load. Trying again…')).toBeVisible();
  });
});

describe('closing a vote', () => {
  it('shows the winner, and can start over', async () => {
    vote = between([ann, bob], []);
    server.clearVote.mockImplementation(() => {
      vote = null;
      return Promise.resolve(true);
    });
    const user = await openVote();
    await user.click(button('Close the vote'));
    expect(server.closeVote).toHaveBeenCalledWith('bar-6');
    expect(screen.getByRole('link', { name: /The winner.*Bar 6/ })).toHaveAttribute(
      'href',
      links.pub('bar-6'),
    );
    await user.click(button('Start over'));
    expect(button('Start a vote')).toBeVisible();
  });

  it('asks who wins a tie', async () => {
    vote = between([ann], [bob]);
    const user = await openVote();
    await user.click(button('Close the vote'));
    expect(server.closeVote).not.toHaveBeenCalled();
    await user.click(button('Keep voting'));
    await user.click(button('Close the vote'));
    await user.click(button('King Lud'));
    expect(server.closeVote).toHaveBeenCalledWith('king-lud');
  });

  it('is up to whoever made the link', async () => {
    vote = between([ann], []);
    await openVote(onSomeoneElsesNight);
    expect(screen.queryByRole('button', { name: 'Close the vote' })).not.toBeInTheDocument();
    expect(screen.getByText('Whoever made the link closes the vote.')).toBeVisible();
  });
});
