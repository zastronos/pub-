import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { links } from '../app/route';
import { checkIn, checkOut, loadCheckIns, type CheckIn } from '../data/checkIns';
import { button, noNight, onANight, openApp } from '../test/openApp';

vi.mock('../data/membership');
vi.mock('../data/amenities');
vi.mock('../data/checkIns');
vi.mock('../data/favourites');
vi.mock('../data/notes');
vi.mock('../data/prices');
vi.mock('../data/pubs');
vi.mock('../data/votes');

/** Stands in for the server's check-ins. */
let checkIns: CheckIn[];

const ann = (pubId: string): CheckIn => ({ id: 'ann', name: 'Ann', isMe: true, pubId });
const bob = (pubId: string): CheckIn => ({ id: 'bob', name: 'Bob', isMe: false, pubId });

beforeEach(() => {
  checkIns = [];
  vi.mocked(loadCheckIns).mockImplementation(() => Promise.resolve(checkIns));
  vi.mocked(checkIn).mockImplementation((pubId) => {
    checkIns = [ann(pubId), ...checkIns.filter(({ isMe }) => !isMe)];
    return Promise.resolve(true);
  });
  vi.mocked(checkOut).mockImplementation(() => {
    checkIns = checkIns.filter(({ isMe }) => !isMe);
    return Promise.resolve();
  });
});

describe('checking in', () => {
  it('joins the friends who are there, and can be taken back', async () => {
    checkIns = [bob('bar-6')];
    const user = await openApp(onANight, links.pub('bar-6'));
    expect(screen.getByText('Bob is here')).toBeVisible();

    await user.click(button('I’m here'));
    expect(checkIn).toHaveBeenCalledWith('bar-6');
    expect(screen.getByText('You and Bob are here')).toBeVisible();

    await user.click(button('Check out'));
    expect(screen.getByText('Bob is here')).toBeVisible();
  });

  it('warns that it means leaving another pub', async () => {
    checkIns = [ann('king-lud')];
    const user = await openApp(onANight, links.pub('bar-6'));
    expect(screen.getByText('Nobody from your night yet.')).toBeVisible();
    expect(screen.getByText(/checks you out of the pub you are in now/)).toBeVisible();
    await user.click(button('I’m here'));
    expect(screen.getByText('You are here')).toBeVisible();
  });

  it('needs a night', async () => {
    await openApp(noNight, links.pub('bar-6'));
    expect(screen.queryByRole('button', { name: 'I’m here' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Tonight' })).toHaveAttribute('href', '#/night');
  });

  it('explains when the night has just ended', async () => {
    vi.mocked(checkIn).mockResolvedValue(false);
    const user = await openApp(onANight, links.pub('bar-6'));
    await user.click(button('I’m here'));
    expect(screen.getByText('Your night has ended. Start a new one.')).toBeVisible();
  });

  it('says when it cannot load', async () => {
    vi.mocked(loadCheckIns).mockRejectedValue(new Error('offline'));
    await openApp(onANight, links.pub('bar-6'));
    expect(screen.getByText('This could not load. Trying again…')).toBeVisible();
  });
});

describe('friends who have checked in', () => {
  beforeEach(() => {
    checkIns = [bob('king-lud')];
  });

  it('show in the pub list', async () => {
    await openApp(onANight);
    expect(screen.getByRole('link', { name: /King Lud.*Bob is here/ })).toBeVisible();
  });

  it('show on the night, with a link to the pub', async () => {
    await openApp(onANight, links.night);
    const people = screen.getAllByRole('listitem').map((person) => person.textContent);
    expect(people).toEqual(['Bob at King Lud', 'Ann (you)']);
    expect(screen.getByRole('link', { name: 'King Lud' })).toHaveAttribute(
      'href',
      links.pub('king-lud'),
    );
  });
});
