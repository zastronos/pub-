import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { links } from '../app/route';
import { button, noNight, openApp, server } from '../test/openApp';

vi.mock('../data/membership');
vi.mock('../data/amenities');
vi.mock('../data/checkIns');
vi.mock('../data/favourites');
vi.mock('../data/notes');
vi.mock('../data/prices');
vi.mock('../data/pubs');
vi.mock('../data/votes');

describe('a member', () => {
  it('changes their name, but not to nothing', async () => {
    const user = await openApp(noNight, links.night);
    const name = screen.getByLabelText('Your name');
    expect(button('Save')).toBeDisabled();
    await user.clear(name);
    await user.click(button('Save'));
    expect(screen.getByText('Enter your name.')).toBeVisible();
    await user.type(name, 'Annie ');
    await user.click(button('Save'));
    expect(server.rename).toHaveBeenCalledExactlyOnceWith('Annie');
  });

  it('is asked before their account is deleted', async () => {
    const user = await openApp(noNight, links.night);
    await user.click(button('Delete my account'));
    expect(server.deleteAccount).not.toHaveBeenCalled();
    await user.click(button('Delete'));
    expect(server.deleteAccount).toHaveBeenCalledOnce();
  });
});
