import { expect, it, vi } from 'vitest';
import { loadFavourites, saveFavourites } from './favourites';

const server = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('./supabase', () => ({ supabase: server }));

it('loads favourites, and has none for someone who is not a member', async () => {
  server.rpc.mockResolvedValueOnce({ data: ['bar-6'], error: null });
  expect(await loadFavourites()).toEqual(['bar-6']);
  server.rpc.mockResolvedValueOnce({ data: null, error: null });
  expect(await loadFavourites()).toEqual([]);
});

it('saves favourites, and says when it could not', async () => {
  server.rpc.mockResolvedValueOnce({ data: null, error: null });
  await saveFavourites(['bar-6']);
  expect(server.rpc).toHaveBeenLastCalledWith('save_favourites', { pub_ids: ['bar-6'] });
  server.rpc.mockResolvedValueOnce({ data: null, error: new Error('offline') });
  await expect(saveFavourites([])).rejects.toThrow('offline');
});
