import { useEffect, useState } from 'react';
import { forgetPhone, loadPushKey, savePhone } from '../data/arrivals';
import { Refusal } from '../ui/useAction';
import { BLOCKED } from './constants';
import { canNotify, findSubscription, isBlocked, subscribe, unsubscribe } from './phone';

export type State = 'loading' | 'failed' | 'unavailable' | 'blocked' | 'off' | 'on';

/** Saves the phone again if notifications are on, because its address can change without warning. */
async function readState(): Promise<State> {
  if (!canNotify()) return 'unavailable';
  if (isBlocked()) return 'blocked';
  const subscription = await findSubscription();
  if (!subscription) return 'off';
  await savePhone(subscription.toJSON());
  return 'on';
}

export function useNotifications() {
  const [state, setState] = useState<State>('loading');
  const [key, setKey] = useState('');

  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      const now = await readState();
      // Loaded before it is needed, because an iPhone only asks for permission straight after a tap.
      const newKey = now === 'off' ? await loadPushKey() : '';
      if (!isCurrent) return;
      setKey(newKey);
      setState(now);
    };
    load().catch(() => {
      if (isCurrent) setState('failed');
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  async function turnOn() {
    const subscription = await subscribe(key);
    if (!subscription) {
      if (isBlocked()) setState('blocked');
      throw new Refusal(BLOCKED);
    }
    await savePhone(subscription.toJSON());
    setState('on');
  }

  async function turnOff() {
    await forgetPhone();
    await unsubscribe();
    setKey(await loadPushKey());
    setState('off');
  }

  return { state, turnOn, turnOff };
}
