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

/** Checks in, and out of anywhere else. False for someone who is not on a night. */
export async function checkIn(pubId: string): Promise<boolean> {
  return unwrap(await supabase.rpc('check_in', { pub_id: pubId })) as boolean;
}

export async function checkOut() {
  unwrap(await supabase.rpc('check_out'));
}
