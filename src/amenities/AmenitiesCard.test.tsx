import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { links } from '../app/route';
import * as data from '../data/amenities';
import type { Amenity } from '../data/amenities';
import { button, noNight, openApp } from '../test/openApp';

vi.mock('../data/membership');
vi.mock('../data/amenities');
vi.mock('../data/checkIns');
vi.mock('../data/favourites');
vi.mock('../data/notes');
vi.mock('../data/prices');
vi.mock('../data/pubs');
vi.mock('../data/votes');

const server = vi.mocked(data);

/** Stands in for what the server knows about King Lud. */
let here: Amenity[];

beforeEach(() => {
  here = [];
  server.loadAmenities.mockImplementation(() => Promise.resolve(new Map([['king-lud', here]])));
  server.addAmenity.mockImplementation((_, amenity) => {
    here = amenity.isSpecial ? [amenity, ...here] : [...here, amenity];
    return Promise.resolve(true);
  });
  server.removeAmenity.mockImplementation((_, name) => {
    here = here.filter((amenity) => amenity.name !== name);
    return Promise.resolve(true);
  });
});

const openPub = () => openApp(noNight, links.pub('king-lud'));

describe('amenities', () => {
  it('are ticked and unticked', async () => {
    const user = await openPub();
    await user.click(button('Darts'));
    expect(button('Darts')).toHaveAttribute('aria-pressed', 'true');
    await user.click(button('Darts'));
    expect(button('Darts')).toHaveAttribute('aria-pressed', 'false');
  });

  it('can be new ones', async () => {
    const user = await openPub();
    await user.click(button('Add a new one'));
    await user.type(screen.getByLabelText('What does it have?'), ' Free  jukebox{Enter}');
    expect(server.addAmenity).toHaveBeenCalledWith('king-lud', {
      name: 'Free jukebox',
      isSpecial: false,
    });
    expect(button('Free jukebox')).toHaveAttribute('aria-pressed', 'true');
  });

  it('can be special, and a removed special can be put back', async () => {
    const user = await openPub();
    await user.click(button('Add a new one'));
    await user.type(screen.getByLabelText('What does it have?'), 'Quiz night');
    await user.click(button('Add as special'));
    await user.click(button('Remove Quiz night'));
    expect(screen.getByText('Removed Quiz night.')).toBeVisible();
    await user.click(button('Undo'));
    expect(button('Remove Quiz night')).toBeVisible();
  });

  it('need a name that the pub does not have yet', async () => {
    here = [{ name: 'Darts', isSpecial: false }];
    const user = await openPub();
    await user.click(button('Add a new one'));
    await user.click(button('Add'));
    expect(screen.getByText('Type a name first.')).toBeVisible();
    await user.type(screen.getByLabelText('What does it have?'), 'darts');
    await user.click(button('Add'));
    expect(screen.getByText('This pub already has that.')).toBeVisible();
    expect(server.addAmenity).not.toHaveBeenCalled();
    await user.click(button('Cancel'));
    expect(button('Add a new one')).toBeVisible();
  });

  it('say when there is no room for more', async () => {
    server.addAmenity.mockResolvedValue(false);
    const user = await openPub();
    await user.click(button('Add a new one'));
    await user.type(screen.getByLabelText('What does it have?'), 'Quiz night{Enter}');
    expect(screen.getByText(/did not save/)).toBeVisible();
  });

  it('go beside the area in the list', async () => {
    here = [
      { name: 'Quiz night', isSpecial: true },
      { name: 'Darts', isSpecial: false },
    ];
    await openApp(noNight);
    expect(screen.getByRole('link', { name: /King Lud/ })).toHaveTextContent(
      'Craigneuk | Quiz night +1 more',
    );
    expect(screen.getByRole('link', { name: /Bar 6/ })).not.toHaveTextContent('|');
  });
});
