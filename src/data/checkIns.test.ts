import { beforeEach, expect, it, vi } from 'vitest';
import { checkIn, checkOut, loadCheckIns } from './checkIns';

const server = vi.hoisted(() => ({ tables: {} as Record<string, unknown>, rpc: vi.fn() }));
vi.mock('./supabase', () => ({
  supabase: {
    auth: {
      getSession: () =>
        Promise.resolve({ data: { session: { user: { id: 'ann' } } }, error: null }),
    },
    from: (table: string) => ({
      select: () => Promise.resolve({ data: server.tables[table], error: null }),
    }),
    rpc: server.rpc,
  },
}));

beforeEach(() => server.rpc.mockReset().mockResolvedValue({ data: null, error: null }));

it('names everyone who is checked in, and leaves out anyone who has just left', async () => {
  server.tables = {
    check_ins: [
      { person_id: 'bob', pub_id: 'bar-6' },
      { person_id: 'gone', pub_id: 'bar-6' },
      { person_id: 'ann', pub_id: 'king-lud' },
    ],
    people: [
      { id: 'ann', name: 'Ann' },
      { id: 'bob', name: 'Bob' },
    ],
  };
  expect(await loadCheckIns()).toEqual([
    { personId: 'ann', name: 'Ann', isMe: true, pubId: 'king-lud' },
    { personId: 'bob', name: 'Bob', isMe: false, pubId: 'bar-6' },
  ]);
});

it('checks in, and says whether there was a night to tell', async () => {
  server.rpc.mockResolvedValue({ data: false, error: null });
  expect(await checkIn('bar-6')).toBe(false);
  expect(server.rpc).toHaveBeenCalledWith('check_in', { pub_id: 'bar-6' });
});

it('checks out', async () => {
  await checkOut();
  expect(server.rpc).toHaveBeenCalledWith('check_out');
});
