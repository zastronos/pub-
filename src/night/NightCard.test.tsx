import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { links } from '../app/route';
import {
  button,
  findHeading,
  noNight,
  onANight,
  onSomeoneElsesNight,
  openApp,
  server,
} from '../test/openApp';

vi.mock('../data/membership');
vi.mock('../data/amenities');
vi.mock('../data/checkIns');
vi.mock('../data/favourites');
vi.mock('../data/notes');
vi.mock('../data/prices');
vi.mock('../data/pubs');
vi.mock('../data/votes');

describe('a member', () => {
  it('sees the code, the ending and who is on the night', async () => {
    await openApp(onANight, links.night);
    expect(screen.getByText('START2')).toBeVisible();
    expect(screen.getByText(/Ends Tuesday.*6:00\s?am/)).toBeVisible();
    const people = screen.getAllByRole('listitem').map((person) => person.textContent);
    expect(people).toEqual(['Bob', 'Ann (you)']);
    expect(server.markUsed).toHaveBeenCalledOnce();
  });

  it('shares the invite link', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { share });
    const user = await openApp(onANight, links.night);
    await user.click(button('Invite friends'));
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringMatching(/#start2$/) }),
    );
    Reflect.deleteProperty(navigator, 'share');
  });

  it('copies the link when the browser cannot share', async () => {
    const user = await openApp(onANight, links.night);
    expect(screen.queryByRole('button', { name: 'Invite friends' })).not.toBeInTheDocument();
    await user.click(button('Copy the link'));
    expect(await navigator.clipboard.readText()).toMatch(/#start2$/);
  });

  it('is told when copying is blocked', async () => {
    const user = await openApp(onANight, links.night);
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('blocked'));
    await user.click(button('Copy the link'));
    expect(screen.getByText(/Could not copy/)).toBeVisible();
  });

  it('starts a night', async () => {
    const user = await openApp(noNight, links.night);
    server.loadMembership.mockResolvedValue(onANight);
    await user.click(button('Start a night'));
    expect(await findHeading('Your night')).toBeVisible();
  });

  it('joins a night without giving a name again', async () => {
    const user = await openApp(noNight, links.night);
    expect(screen.getAllByLabelText('Your name')).toHaveLength(1);
    await user.type(screen.getByLabelText('Invite code or link'), 'start2');
    await user.click(button('Join'));
    expect(server.joinNight).toHaveBeenCalledWith('start2', undefined);
  });

  it('can move to another night from a link, and the link is then used up', async () => {
    const user = await openApp(onANight, '#beach2');
    await user.click(button('Join'));
    expect(server.joinNight).toHaveBeenCalledWith('beach2', undefined);
    expect(location.hash).toBe(links.night);
    expect(screen.queryByRole('heading', { name: 'Join a night' })).not.toBeInTheDocument();
  });

  it('is offered a night whose link is opened while the app is open', async () => {
    await openApp(onANight, links.night);
    location.hash = '#beach2';
    expect(await findHeading('Join a night')).toBeVisible();
  });

  it.each([
    ['Make a new link', 'Replace it', 'startNight'],
    ['Leave the night', 'Leave', 'leaveNight'],
  ] as const)('is asked before: %s', async (label, confirm, change) => {
    const user = await openApp(onANight, links.night);
    await user.click(button(label));
    await user.click(button('Cancel'));
    expect(server[change]).not.toHaveBeenCalled();

    await user.click(button(label));
    await user.click(within(screen.getByRole('group', { name: label })).getByText(confirm));
    expect(server[change]).toHaveBeenCalledOnce();
  });

  it('says so when there is no room for another night', async () => {
    const user = await openApp(onANight, links.night);
    server.startNight.mockResolvedValueOnce('too_many_nights');
    await user.click(button('Make a new link'));
    await user.click(button('Replace it'));
    expect(await screen.findByText(/too many nights on at once/)).toBeVisible();
  });

  it('can only replace the link of a night they made', async () => {
    await openApp(onSomeoneElsesNight, links.night);
    expect(screen.queryByRole('button', { name: 'Make a new link' })).not.toBeInTheDocument();
  });
});
