import { beforeEach, expect, it, vi } from 'vitest';
import { forgetPhone, loadPushKey, savePhone, tellFriends } from './arrivals';

const server = vi.hoisted(() => ({ rpc: vi.fn(), functions: { invoke: vi.fn() } }));
vi.mock('./supabase', () => ({ supabase: server }));

beforeEach(() => {
  server.rpc.mockReset().mockResolvedValue({ data: null, error: null });
  server.functions.invoke.mockReset().mockResolvedValue({ data: { key: 'abc' }, error: null });
});

it('loads the key a phone needs', async () => {
  expect(await loadPushKey()).toBe('abc');
  expect(server.functions.invoke).toHaveBeenCalledWith('arrivals', { method: 'GET' });
});

it('saves and forgets a phone', async () => {
  await savePhone({ endpoint: 'https://push', keys: { p256dh: 'key', auth: 'secret' } });
  expect(server.rpc).toHaveBeenLastCalledWith('save_phone', {
    endpoint: 'https://push',
    p256dh: 'key',
    auth: 'secret',
  });
  await forgetPhone();
  expect(server.rpc).toHaveBeenLastCalledWith('forget_phone');
});

it('tells friends, and says when it could not', async () => {
  await tellFriends();
  expect(server.functions.invoke).toHaveBeenCalledWith('arrivals', { method: 'POST' });
  server.functions.invoke.mockResolvedValue({ data: null, error: new Error('offline') });
  await expect(tellFriends()).rejects.toThrow('offline');
});
