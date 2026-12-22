import { beforeEach, expect, it, vi } from 'vitest';
import { addPrice, loadPrices, undoPrice } from './prices';

const { select, rpc } = vi.hoisted(() => ({ select: vi.fn(), rpc: vi.fn() }));
vi.mock('./supabase', () => ({ supabase: { from: () => ({ select }), rpc } }));

beforeEach(() => vi.resetAllMocks());

it('loads the price for each pub', async () => {
  const price = { pub_id: 'bar-6', pence: 420, price_count: 2, latest_pence: 430 };
  const rows = [{ ...price, noted_at: '2026-12-20T21:00:00+00:00' }];
  select.mockResolvedValue({ data: rows, error: null });
  expect(await loadPrices()).toEqual(
    new Map([
      [
        'bar-6',
        { pence: 420, count: 2, latestPence: 430, notedAt: new Date('2026-12-20T21:00:00Z') },
      ],
    ]),
  );
});

it('adds a price and gives back what undoes it', async () => {
  rpc.mockResolvedValue({ data: 'price-1', error: null });
  expect(await addPrice('bar-6', 420)).toBe('price-1');
  expect(rpc).toHaveBeenCalledWith('add_price', { pub_id: 'bar-6', pence: 420 });
});

it('says whether a price could be undone', async () => {
  rpc.mockResolvedValue({ data: false, error: null });
  expect(await undoPrice('price-1')).toBe(false);
  expect(rpc).toHaveBeenCalledWith('undo_price', { price_id: 'price-1' });
});

it('throws when the server says no', async () => {
  rpc.mockResolvedValue({ data: null, error: new Error('not a member') });
  await expect(addPrice('bar-6', 420)).rejects.toThrow('not a member');
});
