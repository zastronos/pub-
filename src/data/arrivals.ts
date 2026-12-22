import { supabase } from './supabase';
import { unwrap } from './unwrap';

/** What a phone needs to know before it can turn notifications on. */
export async function loadPushKey(): Promise<string> {
  const answer = await supabase.functions.invoke<{ key: string }>('arrivals', { method: 'GET' });
  return (unwrap(answer) as { key: string }).key;
}

/** Saves where to reach this phone, in place of any other phone this person had. */
export async function savePhone({ endpoint, keys }: PushSubscriptionJSON) {
  unwrap(
    await supabase.rpc('save_phone', {
      endpoint: endpoint ?? '',
      p256dh: keys?.p256dh ?? '',
      auth: keys?.auth ?? '',
    }),
  );
}

export async function forgetPhone() {
  unwrap(await supabase.rpc('forget_phone'));
}

/** Notifies this person's friends about the pub they are in. The server does it once per pub. */
export async function tellFriends() {
  unwrap(await supabase.functions.invoke('arrivals', { method: 'POST' }));
}
