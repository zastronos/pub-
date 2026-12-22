import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { links } from '../app/route';
import { loadPubs } from '../data/pubs';
import { button, findHeading, noNight, onANight, openApp } from '../test/openApp';

vi.mock('../data/membership');
vi.mock('../data/amenities');
vi.mock('../data/checkIns');
vi.mock('../data/favourites');
vi.mock('../data/notes');
vi.mock('../data/prices');
vi.mock('../data/pubs');
vi.mock('../data/votes');
vi.mock('./PubMap', () => ({ default: () => <p>The map</p> }));

describe('the pubs', () => {
  it('are the first thing a member sees', async () => {
    await openApp(noNight);
    expect(screen.getAllByRole('listitem').map((row) => row.textContent)).toEqual([
      'Bar 6Town centreabout £4.20estimate',
      'King LudCraigneukabout £4.20estimate',
    ]);
  });

  it('are not loaded for someone who has not joined', async () => {
    await openApp(null, links.pubs);
    expect(loadPubs).not.toHaveBeenCalled();
    expect(await findHeading('Add it to your Home Screen')).toBeVisible();
  });

  it('each have a page with the address and a link to Maps', async () => {
    const user = await openApp(noNight);
    await user.click(screen.getByRole('link', { name: /Bar 6/ }));
    expect(await findHeading('Bar 6')).toHaveFocus();
    expect(screen.getByText(/6 Hill Street/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Open in Maps' })).toHaveAttribute(
      'href',
      expect.stringContaining('maps.apple.com'),
    );
    expect(screen.queryByText(/not exact/)).not.toBeInTheDocument();
  });

  it('say when their pin is only close', async () => {
    await openApp(noNight, links.pub('king-lud'));
    expect(screen.getByText(/close but not exact/)).toBeVisible();
  });

  it('can be missing when an old link names one', async () => {
    await openApp(noNight, links.pub('closed-down'));
    expect(await findHeading('Pub not found')).toBeVisible();
    expect(screen.getByRole('link', { name: 'All pubs' })).toBeVisible();
  });

  it('can be seen on a map', async () => {
    const user = await openApp(noNight);
    await user.click(screen.getByRole('link', { name: 'Map' }));
    expect(await screen.findByText('The map')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Map' })).toHaveAttribute('aria-current', 'page');
  });

  it('can be tried again when they fail to load', async () => {
    vi.mocked(loadPubs).mockRejectedValueOnce(new Error('offline'));
    const user = await openApp(noNight);
    expect(await findHeading('No connection')).toBeVisible();
    await user.click(button('Try again'));
    expect(await screen.findByRole('link', { name: /Bar 6/ })).toBeVisible();
  });

  it('are one tap away from tonight', async () => {
    const user = await openApp(onANight);
    await user.click(screen.getByRole('link', { name: 'Tonight' }));
    expect(await findHeading('Your night')).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Pubs' }));
    expect(await screen.findByRole('link', { name: /Bar 6/ })).toBeVisible();
  });
});
