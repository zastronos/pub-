import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { setInstalled } from '../test/installed';
import { button, findHeading, onANight, openApp, server } from '../test/openApp';

vi.mock('../data/membership');
vi.mock('../data/amenities');
vi.mock('../data/checkIns');
vi.mock('../data/favourites');
vi.mock('../data/notes');
vi.mock('../data/prices');
vi.mock('../data/pubs');
vi.mock('../data/votes');

describe('a new person', () => {
  it('is told how to install when opened in a browser tab', async () => {
    await openApp(null);
    expect(await findHeading('Add it to your Home Screen')).toBeVisible();
    expect(screen.queryByText('You have been invited')).not.toBeInTheDocument();
    expect(server.markUsed).not.toHaveBeenCalled();
  });

  it('is given the code to copy when they open an invite link', async () => {
    const user = await openApp(null, '#start2');
    expect(screen.getByText('START2')).toBeVisible();
    await user.click(button('Copy the code'));
    expect(await navigator.clipboard.readText()).toBe('START2');
    expect(screen.getByText('Copied')).toBeVisible();
  });

  it('can carry on in the browser with the code filled in', async () => {
    const user = await openApp(null, '#start2');
    await user.click(button('Carry on in the browser instead'));
    expect(screen.getByLabelText('Invite code or link')).toHaveValue('START2');
  });

  it('joins with a code and a name on the Home Screen', async () => {
    setInstalled(true);
    const user = await openApp(null);
    await user.type(screen.getByLabelText('Invite code or link'), 'START2');
    await user.type(screen.getByLabelText('Your name'), ' Ann ');
    server.loadMembership.mockResolvedValue(onANight);
    await user.click(button('Join'));

    expect(await findHeading('Your night')).toBeVisible();
    expect(server.joinNight).toHaveBeenCalledWith('start2', 'Ann');
  });

  it('starts a night with only a name', async () => {
    setInstalled(true);
    const user = await openApp(null);
    await user.type(screen.getByLabelText('Your name'), ' Ann ');
    server.loadMembership.mockResolvedValue(onANight);
    await user.click(button('Start a night'));

    expect(await findHeading('Your night')).toBeVisible();
    expect(server.startFirstNight).toHaveBeenCalledWith('Ann');
  });

  it('has to give a name to start a night', async () => {
    setInstalled(true);
    const user = await openApp(null);
    await user.click(button('Start a night'));
    expect(screen.getByText('Enter your name first.')).toBeVisible();
    expect(server.startFirstNight).not.toHaveBeenCalled();
  });

  it.each([
    ['too_many_starts', /Ask a friend for an invite code/],
    ['too_many_nights', /too many nights on at once/],
  ] as const)('is told when they cannot start a night: %s', async (result, message) => {
    setInstalled(true);
    server.startFirstNight.mockResolvedValue(result);
    const user = await openApp(null);
    await user.type(screen.getByLabelText('Your name'), 'Ann');
    await user.click(button('Start a night'));
    expect(screen.getByText(message)).toBeVisible();
  });

  it('has to give a real code and a name', async () => {
    setInstalled(true);
    const user = await openApp(null);
    await user.click(button('Join'));
    expect(screen.getByText(/Codes are 6 letters and numbers/)).toBeVisible();

    await user.type(screen.getByLabelText('Invite code or link'), 'start2');
    await user.click(button('Join'));
    expect(screen.getByText(/Enter your name/)).toBeVisible();
    expect(server.joinNight).not.toHaveBeenCalled();
  });

  it.each([
    ['wrong_code', /That code does not work/],
    ['too_many_tries', /Try again in an hour/],
  ] as const)('is told why the server refused: %s', async (result, message) => {
    setInstalled(true);
    server.joinNight.mockResolvedValue(result);
    const user = await openApp(null, '#start2');
    await user.type(screen.getByLabelText('Your name'), 'Ann');
    await user.click(button('Join'));
    expect(screen.getByText(message)).toBeVisible();
  });

  it('can try again after the connection drops', async () => {
    setInstalled(true);
    server.joinNight.mockRejectedValueOnce(new Error('offline'));
    const user = await openApp(null, '#start2');
    await user.type(screen.getByLabelText('Your name'), 'Ann');
    await user.click(button('Join'));
    expect(screen.getByText(/Check your connection/)).toBeVisible();
    expect(button('Join')).toBeEnabled();
  });
});
