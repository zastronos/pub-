import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Membership } from '../data/membership';
import { links } from '../app/route';
import { button, findHeading, noNight, onANight, server } from '../test/openApp';
import { App } from './App';

vi.mock('../data/membership');
vi.mock('../data/amenities');
vi.mock('../data/checkIns');
vi.mock('../data/favourites');
vi.mock('../data/notes');
vi.mock('../data/prices');
vi.mock('../data/pubs');
vi.mock('../data/votes');

describe('the connection', () => {
  beforeEach(() => history.replaceState(null, '', links.night));

  it('can be tried again when the first load fails', async () => {
    server.loadMembership.mockRejectedValueOnce(new Error('offline'));
    render(<App />);
    expect(await findHeading('No connection')).toBeVisible();
    server.loadMembership.mockResolvedValue(onANight);
    await userEvent.click(button('Try again'));
    expect(await findHeading('Your night')).toBeVisible();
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
