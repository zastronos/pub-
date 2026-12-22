import { tellFriends } from './arrivals';
import { byName, loadFriends, type Friend } from './friends';
import { supabase } from './supabase';
import { unwrap } from './unwrap';

export interface CheckIn extends Friend {
  pubId: string;
}

/** Everyone on this person's night who is at a pub now, by name. */
export async function loadCheckIns(): Promise<CheckIn[]> {
  const [checkIns, friends] = await Promise.all([
    supabase.from('check_ins').select('person_id, pub_id').then(unwrap),
    loadFriends(),
  ]);
  return (checkIns ?? [])
    .flatMap(({ person_id, pub_id }) => {
      const friend = friends.get(person_id);
      // Someone who left between the two questions has no name here any more.
      return friend ? { ...friend, pubId: pub_id } : [];
    })
    .sort(byName);
}

/** Checks in, out of anywhere else, and tells friends. False for someone who is not on a night. */
export async function checkIn(pubId: string): Promise<boolean> {
  const isOnNight = unwrap(await supabase.rpc('check_in', { pub_id: pubId })) as boolean;
  // Not waited for, and a failure is not shown, because the check-in itself has worked.
  if (isOnNight) tellFriends().catch(() => {});
  return isOnNight;
}

export async function checkOut() {
  unwrap(await supabase.rpc('check_out'));
}
