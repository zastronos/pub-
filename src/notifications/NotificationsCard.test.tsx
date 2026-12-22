import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { links } from '../app/route';
import { forgetPhone, loadPushKey, savePhone } from '../data/arrivals';
import { button, noNight, onANight, openApp } from '../test/openApp';
import { removePhone, setPhone } from '../test/phone';

vi.mock('../data/membership');
vi.mock('../data/amenities');
vi.mock('../data/arrivals');
vi.mock('../data/checkIns');
vi.mock('../data/favourites');
vi.mock('../data/notes');
vi.mock('../data/prices');
vi.mock('../data/pubs');
vi.mock('../data/votes');

beforeEach(() => {
  vi.mocked(loadPushKey).mockResolvedValue('abc');
  vi.mocked(savePhone).mockResolvedValue(undefined);
  vi.mocked(forgetPhone).mockResolvedValue(undefined);
});
afterEach(removePhone);

const turnOn = 'Turn on notifications';
const turnOff = 'Turn off notifications';

describe('notifications', () => {
  it('can be turned on and off', async () => {
    const phone = setPhone();
    const user = await openApp(onANight, links.night);
    await user.click(button(turnOn));
    expect(phone.subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: 'abc',
    });
    expect(savePhone).toHaveBeenCalledOnce();

    await user.click(button(turnOff));
    expect(forgetPhone).toHaveBeenCalledOnce();
    expect(phone.unsubscribe).toHaveBeenCalledOnce();
    expect(button(turnOn)).toBeVisible();
  });

  it('save the phone again when the app opens, in case its address has changed', async () => {
    setPhone({ permission: 'granted', isOn: true });
    await openApp(onANight, links.night);
    expect(button(turnOff)).toBeVisible();
    expect(savePhone).toHaveBeenCalledOnce();
  });

  it('explain what to do after a no', async () => {
    setPhone({ answer: 'denied' });
    const user = await openApp(onANight, links.night);
    await user.click(button(turnOn));
    expect(screen.getByText(/go to Settings, Notifications, Wishaw pubs/)).toBeVisible();
    expect(screen.queryByRole('button', { name: turnOn })).not.toBeInTheDocument();
    expect(savePhone).not.toHaveBeenCalled();
  });

  it('can be tried again if the question was closed', async () => {
    setPhone({ answer: 'default' });
    const user = await openApp(onANight, links.night);
    await user.click(button(turnOn));
    expect(screen.getByText(/not allowed yet/)).toBeVisible();
    expect(button(turnOn)).toBeEnabled();
  });

  it('need the app to be on the Home Screen', async () => {
    await openApp(onANight, links.night);
    expect(screen.getByText(/open the app from your Home Screen/)).toBeVisible();
  });

  it('say when they cannot load', async () => {
    vi.mocked(loadPushKey).mockRejectedValue(new Error('offline'));
    setPhone();
    await openApp(onANight, links.night);
    expect(screen.getByText(/could not load. Open the app again/)).toBeVisible();
  });

  it('stop when the account is deleted', async () => {
    const phone = setPhone({ permission: 'granted', isOn: true });
    const user = await openApp(noNight, links.night);
    await user.click(button('Delete my account'));
    await user.click(button('Delete'));
    expect(phone.unsubscribe).toHaveBeenCalledOnce();
  });
});
