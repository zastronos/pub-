import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { links } from '../app/route';
import { setInstalled } from '../test/installed';
import {
  button,
  findHeading,
  noNight,
  onANight,
  openApp,
  server,
  signInCode,
} from '../test/openApp';

vi.mock('../data/membership');
vi.mock('../data/amenities');
vi.mock('../data/checkIns');
vi.mock('../data/favourites');
vi.mock('../data/notes');
vi.mock('../data/prices');
vi.mock('../data/pubs');
vi.mock('../data/votes');

beforeEach(() => setInstalled(true));

const codeBox = () => screen.getByLabelText('Sign-in code (optional)');

describe('someone new', () => {
  async function getIn() {
    const user = await openApp(null);
    await user.type(screen.getByLabelText('Your name'), 'Ann');
    server.loadMembership.mockResolvedValue(onANight);
    await user.click(button('Start a night'));
    await findHeading('Your night');
    return user;
  }

  it('is given a code to copy, until they say they have saved it', async () => {
    const user = await getIn();
    expect(await findHeading('Save your sign-in code')).toBeVisible();
    await user.click(button('Copy the sign-in code'));
    expect(await navigator.clipboard.readText()).toBe(signInCode);
    await user.click(button('Done'));
    expect(screen.queryByText(signInCode)).not.toBeInTheDocument();
  });

  it('still gets in when the code cannot be made', async () => {
    server.makeSignInCode.mockRejectedValue(new Error('offline'));
    await getIn();
    expect(screen.queryByText('Save your sign-in code')).not.toBeInTheDocument();
  });
});

describe('someone with a code', () => {
  it('signs in with it, and is not offered a new account', async () => {
    const user = await openApp(null);
    expect(screen.queryByRole('button', { name: 'Sign in' })).not.toBeInTheDocument();
    await user.type(codeBox(), signInCode);
    expect(screen.queryByRole('button', { name: 'Start a night' })).not.toBeInTheDocument();
    server.loadMembership.mockResolvedValue(noNight);
    await user.click(button('Sign in'));

    expect(await screen.findByText('Bar 6')).toBeVisible();
    expect(server.signInWithCode).toHaveBeenCalledExactlyOnceWith(signInCode);
    expect(server.makeSignInCode).not.toHaveBeenCalled();
  });

  it('keeps the invite link that they opened', async () => {
    const user = await openApp(null, '#start2');
    await user.type(codeBox(), signInCode);
    server.loadMembership.mockResolvedValue(noNight);
    await user.click(button('Sign in'));
    await findHeading('Tonight');
    expect(screen.getByLabelText('Invite code or link')).toHaveValue('START2');
  });

  it.each([
    ['not_a_code', /look like john#2212-K7QM9X/],
    ['wrong_code', /does not work/],
    ['too_many_tries', /Try again in an hour/],
  ] as const)('is told when it is refused: %s', async (result, message) => {
    server.signInWithCode.mockResolvedValue(result);
    const user = await openApp(null);
    await user.type(codeBox(), 'ann{Enter}');
    expect(await screen.findByText(message)).toBeVisible();
  });

  it('does nothing with an empty box', async () => {
    const user = await openApp(null);
    await user.type(screen.getByLabelText('Your name'), 'Ann{Enter}');
    expect(server.signInWithCode).not.toHaveBeenCalled();
  });
});

describe('a member', () => {
  it('can get a new code', async () => {
    const user = await openApp(noNight, links.night);
    expect(screen.queryByText(signInCode)).not.toBeInTheDocument();
    await user.click(button('Get a new sign-in code'));
    expect(await screen.findByText(signInCode)).toBeVisible();
    expect(server.makeSignInCode).toHaveBeenCalledOnce();
  });
});
