import { beforeEach, expect, it, vi } from 'vitest';
import { checkIn, checkOut, loadCheckIns } from './checkIns';

const server = vi.hoisted(() => ({
  tables: {} as Record<string, unknown>,
  rpc: vi.fn(),
  invoke: vi.fn(),
}));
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
    functions: { invoke: server.invoke },
  },
}));

beforeEach(() => {
  server.rpc.mockReset().mockResolvedValue({ data: null, error: null });
  server.invoke.mockReset().mockResolvedValue({ data: null, error: null });
});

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
    { id: 'ann', name: 'Ann', isMe: true, pubId: 'king-lud' },
    { id: 'bob', name: 'Bob', isMe: false, pubId: 'bar-6' },
  ]);
});

it('checks in, and says whether there was a night to tell', async () => {
  server.rpc.mockResolvedValue({ data: false, error: null });
  expect(await checkIn('bar-6')).toBe(false);
  expect(server.rpc).toHaveBeenCalledWith('check_in', { pub_id: 'bar-6' });
  expect(server.invoke).not.toHaveBeenCalled();
});

it('tells friends about a check-in, which still counts if that fails', async () => {
  server.rpc.mockResolvedValue({ data: true, error: null });
  server.invoke.mockResolvedValue({ data: null, error: new Error('offline') });
  expect(await checkIn('bar-6')).toBe(true);
  expect(server.invoke).toHaveBeenCalledExactlyOnceWith('arrivals', { method: 'POST' });
});

it('checks out', async () => {
  await checkOut();
  expect(server.rpc).toHaveBeenCalledWith('check_out');
});
