import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { links } from '../app/route';
import { addNote, loadAverages, loadNotes, undoNote, type Note } from '../data/notes';
import { button, noNight, onANight, openApp } from '../test/openApp';
import { note as makeNote } from '../test/notes';

vi.mock('../data/membership');
vi.mock('../data/amenities');
vi.mock('../data/checkIns');
vi.mock('../data/favourites');
vi.mock('../data/notes');
vi.mock('../data/prices');
vi.mock('../data/pubs');
vi.mock('../data/votes');

/** Stands in for the server's notes. */
let notes: Map<string, Note>;

const note = (details: Partial<Note> = {}, minutesAgo = 0) =>
  makeNote({ notedAt: new Date(Date.now() - minutesAgo * 60_000), ...details });

beforeEach(() => {
  notes = new Map();
  vi.mocked(loadNotes).mockImplementation(() => Promise.resolve(new Map(notes)));
  vi.mocked(addNote).mockImplementation((pubId, level, source) => {
    notes.set(pubId, note({ level, source, authorId: 'ann' }));
    return Promise.resolve('note-1');
  });
  vi.mocked(undoNote).mockImplementation(() => {
    notes.clear();
    return Promise.resolve(true);
  });
});

const openBar6 = () => openApp(onANight, links.pub('bar-6'));

describe('how busy a pub is', () => {
  it('takes one tap on its page to say', async () => {
    const user = await openBar6();
    expect(screen.getByText('Nobody has said in the last 3 hours.')).toBeVisible();
    await user.click(button('Rammed'));
    expect(addNote).toHaveBeenCalledWith('bar-6', 3, 'there');
    expect(screen.getByText('just now, from you (there at the time)')).toBeVisible();
    expect(screen.getByText('Saved rammed.')).toBeVisible();
  });

  it('can come from a phone call instead', async () => {
    const user = await openBar6();
    await user.click(button('Phoned'));
    expect(button('Phoned')).toHaveAttribute('aria-pressed', 'true');
    await user.click(button('Quiet'));
    expect(addNote).toHaveBeenCalledWith('bar-6', 1, 'phoned');
  });

  it('can be undone', async () => {
    const user = await openBar6();
    await user.click(button('Dead'));
    await user.click(button('Undo'));
    expect(undoNote).toHaveBeenCalledWith('note-1');
    expect(screen.getByText('Nobody has said in the last 3 hours.')).toBeVisible();
  });

  it('names a friend on the same night', async () => {
    notes.set('bar-6', note({ authorId: 'bob' }, 12));
    await openBar6();
    expect(screen.getByText('12 min ago, from Bob (there at the time)')).toBeVisible();
  });

  it('names nobody else', async () => {
    notes.set('bar-6', note({ source: 'heard' }, 125));
    await openBar6();
    expect(screen.getByText('2 hr ago, from someone (second-hand)')).toBeVisible();
  });

  it('is an average when more than one person has said', async () => {
    notes.set('bar-6', note({ people: 3, latestLevel: 3, authorId: 'bob' }, 5));
    await openBar6();
    expect(screen.getByText('Busy', { selector: 'strong' })).toBeVisible();
    expect(screen.getByText(/The average of what 3 people said/)).toHaveTextContent(
      'Newest: rammed, 5 min ago, from Bob (there at the time).',
    );
  });

  it('says when it cannot load', async () => {
    vi.mocked(loadNotes).mockRejectedValue(new Error('offline'));
    await openBar6();
    expect(screen.getByText('The notes could not load. Trying again…')).toBeVisible();
  });
});

describe('busyness in the list', () => {
  const rows = () => screen.getAllByRole('listitem').map((row) => row.textContent);

  it('can put the busiest pub first', async () => {
    notes.set('king-lud', note({ level: 3 }, 5));
    const user = await openApp(noNight);
    expect(rows()[1]).toContain('Rammed, 5 min ago');
    await user.click(button('Busiest first'));
    expect(rows()[0]).toMatch(/^Busiest right nowKing Lud/);

    // One order at a time.
    await user.click(button('Cheapest first'));
    expect(button('Busiest first')).toHaveAttribute('aria-pressed', 'false');
    await user.click(button('Cheapest first'));
    expect(rows()[0]).toMatch(/^Bar 6/);
  });

  it('explains itself when nobody has said', async () => {
    const user = await openApp(noNight);
    await user.click(button('Busiest first'));
    expect(screen.getByText(/No notes in the last 3 hours/)).toBeVisible();
  });
});

describe('how busy a pub usually is', () => {
  const setNow = (at: string) => vi.useFakeTimers({ now: new Date(at), toFake: ['Date'] });
  afterEach(() => vi.useRealTimers());

  it('stands in until someone says', async () => {
    setNow('2026-12-25T21:00Z');
    const user = await openBar6();
    expect(screen.getByText('Usually busy')).toBeVisible();
    expect(screen.getByText('Our guess for this time')).toBeVisible();
    await user.click(button('Dead'));
    expect(screen.queryByText('Usually busy')).not.toBeInTheDocument();
  });

  it('goes by past notes once there are enough', async () => {
    setNow('2026-12-25T21:00Z');
    vi.mocked(loadAverages).mockResolvedValue([
      { pubId: 'bar-6', day: 5, band: 'night', level: 3 },
    ]);
    await openBar6();
    expect(screen.getByText('Usually rammed')).toBeVisible();
    expect(screen.getByText('The average of past notes at this time')).toBeVisible();
  });

  it('is left out when the pubs are shut', async () => {
    setNow('2026-12-25T04:00Z');
    await openBar6();
    expect(screen.queryByText(/^Usually/)).not.toBeInTheDocument();
  });

  it('can be seen for the whole week', async () => {
    const user = await openBar6();
    await user.click(screen.getByText('See a usual week'));
    const friday = screen.getByRole('row', { name: /^Fri/ });
    expect(
      within(friday)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['Dead', 'Quiet', 'Busy']);
  });

  it('shows in the list', async () => {
    setNow('2026-12-25T21:00Z');
    await openApp(noNight);
    expect(screen.getAllByText('Usually busy')).toHaveLength(2);
  });
});
