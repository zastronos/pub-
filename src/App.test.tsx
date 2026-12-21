import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import * as api from './membership';
import type { Membership } from './membership';
import { setInstalled } from './test/installed';

vi.mock('./membership');
const server = vi.mocked(api);

const ann = { id: 'ann', name: 'Ann' };
const bob = { id: 'bob', name: 'Bob' };
const night = {
  code: 'start2',
  endsAt: new Date('2026-12-22T06:00:00Z'),
  isMine: true,
  people: [bob, ann],
};
const onANight: Membership = { me: ann, night };
const noNight: Membership = { me: ann, night: null };

const heading = (name: string) => screen.findByRole('heading', { name });
const button = (name: string) => screen.getByRole('button', { name });

/** Opens the app, signed in as whoever the server says. */
async function open(membership: Membership | null, hash = '') {
  history.replaceState(null, '', `/pub-/${hash}`);
  server.loadMembership.mockResolvedValue(membership);
  const user = userEvent.setup();
  render(<App />);
  await act(async () => {});
  return user;
}

beforeEach(() => {
  server.loadMembership.mockReset();
  server.joinNight.mockReset().mockResolvedValue('joined');
  for (const change of ['startNight', 'leaveNight', 'rename', 'deleteAccount', 'markUsed'] as const)
    server[change].mockReset().mockResolvedValue(undefined);
});
afterEach(() => history.replaceState(null, '', '/'));

describe('a new person', () => {
  it('is told how to install when opened in a browser tab', async () => {
    await open(null);
    expect(await heading('Add it to your Home Screen')).toBeVisible();
    expect(screen.queryByText('You have been invited')).not.toBeInTheDocument();
    expect(server.markUsed).not.toHaveBeenCalled();
  });

  it('is given the code to copy when they open an invite link', async () => {
    const user = await open(null, '#start2');
    expect(screen.getByText('START2')).toBeVisible();
    await user.click(button('Copy the code'));
    expect(await navigator.clipboard.readText()).toBe('START2');
    expect(screen.getByText('Copied')).toBeVisible();
  });

  it('can carry on in the browser with the code filled in', async () => {
    const user = await open(null, '#start2');
    await user.click(button('Carry on in the browser instead'));
    expect(screen.getByLabelText('Invite code or link')).toHaveValue('START2');
  });

  it('joins with a code and a name on the Home Screen', async () => {
    setInstalled(true);
    const user = await open(null);
    await user.type(screen.getByLabelText('Invite code or link'), 'START2');
    await user.type(screen.getByLabelText('Your name'), ' Ann ');
    server.loadMembership.mockResolvedValue(onANight);
    await user.click(button('Join'));

    expect(await heading('Your night')).toBeVisible();
    expect(server.joinNight).toHaveBeenCalledWith('start2', 'Ann');
  });

  it('has to give a real code and a name', async () => {
    setInstalled(true);
    const user = await open(null);
    await user.click(button('Join'));
    expect(screen.getByRole('alert')).toHaveTextContent('Codes are 6 letters and numbers');

    await user.type(screen.getByLabelText('Invite code or link'), 'start2');
    await user.click(button('Join'));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter your name');
    expect(server.joinNight).not.toHaveBeenCalled();
  });

  it.each([
    ['wrong_code', 'That code does not work'],
    ['too_many_tries', 'Try again in an hour'],
  ] as const)('is told why the server refused: %s', async (result, message) => {
    setInstalled(true);
    server.joinNight.mockResolvedValue(result);
    const user = await open(null, '#start2');
    await user.type(screen.getByLabelText('Your name'), 'Ann');
    await user.click(button('Join'));
    expect(screen.getByRole('alert')).toHaveTextContent(message);
  });

  it('can try again after the connection drops', async () => {
    setInstalled(true);
    server.joinNight.mockRejectedValueOnce(new Error('offline'));
    const user = await open(null, '#start2');
    await user.type(screen.getByLabelText('Your name'), 'Ann');
    await user.click(button('Join'));
    expect(screen.getByRole('alert')).toHaveTextContent('Check your connection');
    expect(button('Join')).toBeEnabled();
  });
});

describe('a member', () => {
  it('sees the code, the ending and who is on the night', async () => {
    await open(onANight);
    expect(screen.getByText('START2')).toBeVisible();
    expect(screen.getByText(/Ends Tuesday.*6:00\s?am/)).toBeVisible();
    const people = screen.getAllByRole('listitem').map((person) => person.textContent);
    expect(people).toEqual(['Bob', 'Ann (you)']);
    expect(server.markUsed).toHaveBeenCalledOnce();
  });

  it('shares the invite link', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { share });
    const user = await open(onANight);
    await user.click(button('Invite friends'));
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringMatching(/#start2$/) }),
    );
    Reflect.deleteProperty(navigator, 'share');
  });

  it('copies the link when the browser cannot share', async () => {
    const user = await open(onANight);
    expect(screen.queryByRole('button', { name: 'Invite friends' })).not.toBeInTheDocument();
    await user.click(button('Copy the link'));
    expect(await navigator.clipboard.readText()).toMatch(/#start2$/);
  });

  it('is told when copying is blocked', async () => {
    const user = await open(onANight);
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('blocked'));
    await user.click(button('Copy the link'));
    expect(screen.getByText(/Could not copy/)).toBeVisible();
  });

  it('starts a night', async () => {
    const user = await open(noNight);
    server.loadMembership.mockResolvedValue(onANight);
    await user.click(button('Start a night'));
    expect(await heading('Your night')).toBeVisible();
  });

  it('joins a night without giving a name again', async () => {
    const user = await open(noNight);
    expect(screen.getAllByLabelText('Your name')).toHaveLength(1);
    await user.type(screen.getByLabelText('Invite code or link'), 'start2');
    await user.click(button('Join'));
    expect(server.joinNight).toHaveBeenCalledWith('start2', undefined);
  });

  it('can move to another night from a link, and the link is then used up', async () => {
    const user = await open(onANight, '#beach2');
    await user.click(button('Join'));
    expect(server.joinNight).toHaveBeenCalledWith('beach2', undefined);
    expect(location.hash).toBe('');
    expect(screen.queryByRole('heading', { name: 'Join a night' })).not.toBeInTheDocument();
  });

  it('is offered a night whose link is opened while the app is open', async () => {
    await open(onANight);
    location.hash = '#beach2';
    expect(await heading('Join a night')).toBeVisible();
  });

  it.each([
    ['Make a new link', 'Replace it', 'startNight'],
    ['Leave the night', 'Leave', 'leaveNight'],
    ['Delete my account', 'Delete', 'deleteAccount'],
  ] as const)('is asked before: %s', async (label, confirm, change) => {
    const user = await open(onANight);
    await user.click(button(label));
    await user.click(button('Cancel'));
    expect(server[change]).not.toHaveBeenCalled();

    await user.click(button(label));
    await user.click(within(screen.getByRole('group', { name: label })).getByText(confirm));
    expect(server[change]).toHaveBeenCalledOnce();
  });

  it('can only replace the link of a night they made', async () => {
    await open({ me: ann, night: { ...night, isMine: false } });
    expect(screen.queryByRole('button', { name: 'Make a new link' })).not.toBeInTheDocument();
  });

  it('changes their name, but not to nothing', async () => {
    const user = await open(noNight);
    const name = screen.getByLabelText('Your name');
    expect(button('Save')).toBeDisabled();
    await user.clear(name);
    await user.click(button('Save'));
    expect(screen.getByText('Enter your name.')).toBeVisible();
    await user.type(name, 'Annie ');
    await user.click(button('Save'));
    expect(server.rename).toHaveBeenCalledExactlyOnceWith('Annie');
  });
});

describe('the connection', () => {
  it('can be tried again when the first load fails', async () => {
    server.loadMembership.mockRejectedValueOnce(new Error('offline'));
    render(<App />);
    expect(await heading('No connection')).toBeVisible();
    server.loadMembership.mockResolvedValue(onANight);
    await userEvent.click(button('Try again'));
    expect(await heading('Your night')).toBeVisible();
  });

  it('is checked every 30 seconds, and the last answer stays up when it drops', async () => {
    vi.useFakeTimers();
    server.loadMembership.mockResolvedValue(onANight);
    render(<App />);
    await act(() => vi.advanceTimersByTimeAsync(0));

    server.loadMembership.mockRejectedValue(new Error('offline'));
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    expect(screen.getByText(/This may be out of date/)).toBeVisible();
    expect(screen.getByText('START2')).toBeVisible();
  });

  it('is left alone while the app is in the background', async () => {
    vi.useFakeTimers();
    await act(async () => {});
    server.loadMembership.mockResolvedValue(noNight);
    render(<App />);
    await act(() => vi.advanceTimersByTimeAsync(0));
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    await act(() => vi.advanceTimersByTimeAsync(90_000));
    expect(server.loadMembership).toHaveBeenCalledTimes(1);

    visibility.mockReturnValue('visible');
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
    expect(server.loadMembership).toHaveBeenCalledTimes(2);
  });

  it('ignores a slow answer that arrives after a newer one', async () => {
    let answerSlowly: (membership: Membership) => void = () => {};
    server.loadMembership.mockReturnValueOnce(new Promise((resolve) => (answerSlowly = resolve)));
    server.loadMembership.mockResolvedValue(onANight);
    render(<App />);
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
    await act(async () => answerSlowly(noNight));
    expect(screen.getByText('START2')).toBeVisible();
  });
});
