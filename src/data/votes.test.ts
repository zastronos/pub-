import { beforeEach, describe, expect, it, vi } from 'vitest';
import { castVote, clearVote, closeVote, loadVote, startVote, suggestPub } from './votes';

const server = vi.hoisted(() => ({ tables: {} as Record<string, unknown>, rpc: vi.fn() }));
vi.mock('./supabase', () => ({
  supabase: {
    auth: {
      getSession: () =>
        Promise.resolve({ data: { session: { user: { id: 'ann' } } }, error: null }),
    },
    from: (table: string) => {
      const answer = Promise.resolve({ data: server.tables[table], error: null });
      const query = Object.assign(answer, { maybeSingle: () => answer, order: () => answer });
      return { select: () => query };
    },
    rpc: server.rpc,
  },
}));

beforeEach(() => server.rpc.mockReset().mockResolvedValue({ data: true, error: null }));

describe('loadVote', () => {
  it('is null when nobody has started one', async () => {
    server.tables = { votes: null, vote_options: [], ballots: [], people: [] };
    expect(await loadVote()).toBeNull();
  });

  it('lists who voted for each pub, by name', async () => {
    server.tables = {
      votes: { winner_id: null },
      vote_options: [{ pub_id: 'melody' }, { pub_id: 'bar-6' }],
      ballots: [
        { person_id: 'bob', pub_id: 'bar-6' },
        { person_id: 'ann', pub_id: 'bar-6' },
        { person_id: 'gone', pub_id: 'melody' },
      ],
      people: [
        { id: 'bob', name: 'Bob' },
        { id: 'ann', name: 'Ann' },
      ],
    };
    expect(await loadVote()).toEqual({
      winnerId: null,
      options: [
        { pubId: 'melody', voters: [] },
        {
          pubId: 'bar-6',
          voters: [
            { id: 'ann', name: 'Ann', isMe: true },
            { id: 'bob', name: 'Bob', isMe: false },
          ],
        },
      ],
    });
  });
});

it.each([
  [() => startVote(['a', 'b']), 'start_vote', { pub_ids: ['a', 'b'] }],
  [() => suggestPub('a'), 'suggest_pub', { pub_id: 'a' }],
  [() => castVote(null), 'cast_vote', { pub_id: null }],
  [() => closeVote('a'), 'close_vote', { winner_id: 'a' }],
])('asks the server: %s', async (action, name, details) => {
  expect(await action()).toBe(true);
  expect(server.rpc).toHaveBeenCalledWith(name, details);
});

it('says when something came too late', async () => {
  server.rpc.mockResolvedValue({ data: false, error: null });
  expect(await clearVote()).toBe(false);
});
