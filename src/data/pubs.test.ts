import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadPubs } from './pubs';
import { pub } from '../test/pubs';

const select = vi.hoisted(() => vi.fn());
vi.mock('./supabase', () => ({ supabase: { from: () => ({ select }) } }));

beforeEach(() => select.mockReset());

describe('loadPubs', () => {
  it('sorts from A to Z without counting "The"', async () => {
    const names = ['The Melody Bar', 'King Lud', 'The Auld Hoose', 'Bar 6'];
    select.mockResolvedValue({ data: names.map((name) => pub({ id: name, name })), error: null });
    const sorted = (await loadPubs()).map(({ name }) => name);
    expect(sorted).toEqual(['The Auld Hoose', 'Bar 6', 'King Lud', 'The Melody Bar']);
  });

  it('throws when the server cannot be reached', async () => {
    select.mockResolvedValue({ data: null, error: new Error('offline') });
    await expect(loadPubs()).rejects.toThrow('offline');
  });
});
