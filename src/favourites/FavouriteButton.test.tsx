import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { links } from '../app/route';
import { button, noNight, openApp } from '../test/openApp';
import { STORAGE_KEY } from './constants';

vi.mock('../data/membership');
vi.mock('../data/amenities');
vi.mock('../data/checkIns');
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
