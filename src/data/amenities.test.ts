import { beforeEach, expect, it, vi } from 'vitest';
import { addAmenity, loadAmenities, removeAmenity } from './amenities';

const { rows, rpc } = vi.hoisted(() => ({ rows: vi.fn(), rpc: vi.fn() }));
vi.mock('./supabase', () => ({
  supabase: { from: () => ({ select: () => ({ order: () => ({ order: rows }) }) }), rpc },
}));

beforeEach(() => vi.resetAllMocks());

it('groups what each pub has, in the order the server gives', async () => {
  const data = [
    { pub_id: 'bar-6', name: 'Karaoke', is_special: true },
    { pub_id: 'king-lud', name: 'Darts', is_special: false },
    { pub_id: 'bar-6', name: 'Food', is_special: false },
  ];
  rows.mockResolvedValue({ data, error: null });
  expect(await loadAmenities()).toEqual(
    new Map([
      [
        'bar-6',
        [
          { name: 'Karaoke', isSpecial: true },
          { name: 'Food', isSpecial: false },
        ],
      ],
      ['king-lud', [{ name: 'Darts', isSpecial: false }]],
    ]),
  );
});

it('adds and removes one', async () => {
  rpc.mockResolvedValue({ data: true, error: null });
  expect(await addAmenity('bar-6', { name: 'Darts', isSpecial: false })).toBe(true);
  expect(rpc).toHaveBeenLastCalledWith('add_amenity', {
    pub_id: 'bar-6',
    name: 'Darts',
    is_special: false,
  });
  expect(await removeAmenity('bar-6', 'Darts')).toBe(true);
  expect(rpc).toHaveBeenLastCalledWith('remove_amenity', { pub_id: 'bar-6', name: 'Darts' });
});
