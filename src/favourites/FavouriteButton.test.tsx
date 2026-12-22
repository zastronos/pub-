import { act, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { links } from '../app/route';
import { button, noNight, openApp } from '../test/openApp';
import { loadFavourites, saveFavourites } from '../data/favourites';
import { STORAGE_KEY } from './constants';

vi.mock('../data/membership');
vi.mock('../data/amenities');
vi.mock('../data/checkIns');
vi.mock('../data/favourites');
vi.mock('../data/notes');
vi.mock('../data/prices');
vi.mock('../data/pubs');
vi.mock('../data/votes');

beforeEach(() => localStorage.clear());

const pubNames = () => screen.queryAllByRole('listitem').map((row) => row.textContent);

describe('favourites', () => {
  it('start empty, and say how to add one', async () => {
    const user = await openApp(noNight);
    await user.click(screen.getByRole('link', { name: 'Favourites' }));
    expect(screen.getByRole('link', { name: 'Favourites' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByText(/No favourites yet/)).toBeVisible();
    expect(pubNames()).toEqual([]);
  });

  it('are added and removed on the page of a pub', async () => {
    const user = await openApp(noNight, links.pub('king-lud'));
    expect(button('Favourite')).toHaveAttribute('aria-pressed', 'false');
    await user.click(button('Favourite'));
    expect(button('Favourite')).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('link', { name: 'All pubs' }));
    await user.click(await screen.findByRole('link', { name: 'Favourites' }));
    expect(pubNames()).toEqual([expect.stringMatching(/^King Lud, a favourite/)]);

    await user.click(screen.getByRole('link', { name: /King Lud/ }));
    await user.click(button('Favourite'));
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('are remembered, and can be put in order of price', async () => {
    localStorage.setItem(STORAGE_KEY, 'king-lud bar-6 closed-down');
    const user = await openApp(noNight, links.favourites);
    expect(pubNames()).toHaveLength(2);
    await user.click(button('Cheapest first'));
    expect(pubNames()).toHaveLength(2);
  });

  it('are forgotten with the account', async () => {
    localStorage.setItem(STORAGE_KEY, 'king-lud');
    const user = await openApp(noNight, links.night);
    await user.click(button('Delete my account'));
    await user.click(button('Delete'));
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});

describe('the copy on the account', () => {
  const save = vi.mocked(saveFavourites);
  const reopen = () => act(async () => document.dispatchEvent(new Event('visibilitychange')));

  it('gets the ones that were only on the phone', async () => {
    localStorage.setItem(STORAGE_KEY, 'king-lud');
    await openApp(noNight);
    expect(save).toHaveBeenCalledExactlyOnceWith(['king-lud']);
  });

  it('adds its own to a phone that the person is new to, once', async () => {
    localStorage.setItem(STORAGE_KEY, 'king-lud');
    vi.mocked(loadFavourites).mockResolvedValue(['bar-6', 'king-lud']);
    await openApp(noNight, links.favourites);
    expect(pubNames()).toHaveLength(2);
    expect(save).toHaveBeenCalledExactlyOnceWith(['king-lud', 'bar-6']);

    await reopen();
    expect(loadFavourites).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledOnce();
  });

  it('follows each change', async () => {
    const user = await openApp(noNight, links.pub('king-lud'));
    await user.click(button('Favourite'));
    expect(save).toHaveBeenLastCalledWith(['king-lud']);
    await user.click(button('Favourite'));
    expect(save).toHaveBeenLastCalledWith([]);
  });

  it('is not overwritten when it could not be read, and is tried again later', async () => {
    vi.mocked(loadFavourites).mockRejectedValueOnce(new Error('offline'));
    await openApp(noNight);
    expect(save).not.toHaveBeenCalled();

    vi.mocked(loadFavourites).mockResolvedValue(['bar-6']);
    await reopen();
    expect(save).toHaveBeenCalledExactlyOnceWith(['bar-6']);
  });
});
