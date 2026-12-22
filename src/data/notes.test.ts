import { beforeEach, expect, it, vi } from 'vitest';
import { addNote, loadAverages, loadNotes, undoNote } from './notes';

const { select, rpc } = vi.hoisted(() => ({ select: vi.fn(), rpc: vi.fn() }));
vi.mock('./supabase', () => ({ supabase: { from: () => ({ select }), rpc } }));

beforeEach(() => vi.resetAllMocks());

it('loads how busy each pub is', async () => {
  const note = { pub_id: 'bar-6', level: 2, people: 3, source: 'there' };
  select.mockResolvedValue({
    data: [{ ...note, latest_level: 1, noted_at: '2026-12-21T21:00:00+00:00', author_id: 'ann' }],
    error: null,
  });
  const notedAt = new Date('2026-12-21T21:00:00Z');
  expect(await loadNotes()).toEqual(
    new Map([
      ['bar-6', { level: 2, people: 3, latestLevel: 1, source: 'there', notedAt, authorId: 'ann' }],
    ]),
  );
});

it('loads the averages', async () => {
  const average = { day: 5, band: 'night', level: 3 };
  select.mockResolvedValue({ data: [{ pub_id: 'bar-6', ...average }], error: null });
  expect(await loadAverages()).toEqual([{ pubId: 'bar-6', ...average }]);
});

it('adds a note and gives back what undoes it', async () => {
  rpc.mockResolvedValue({ data: 'note-1', error: null });
  expect(await addNote('bar-6', 3, 'phoned')).toBe('note-1');
  expect(rpc).toHaveBeenCalledWith('add_note', { pub_id: 'bar-6', level: 3, source: 'phoned' });
});

it('says whether a note could be undone', async () => {
  rpc.mockResolvedValue({ data: false, error: null });
  expect(await undoNote('note-1')).toBe(false);
  expect(rpc).toHaveBeenCalledWith('undo_note', { note_id: 'note-1' });
});
