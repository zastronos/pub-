import { supabase } from './supabase';
import { unwrap } from './unwrap';

export interface CheckIn {
  personId: string;
  name: string;
  isMe: boolean;
  pubId: string;
}

/** Everyone on this person's night who is at a pub now, by name. */
export async function loadCheckIns(): Promise<CheckIn[]> {
  // Row level security limits both to this person and the night they are on.
  const [{ session }, checkIns, people] = await Promise.all([
    supabase.auth.getSession().then(unwrap),
    supabase.from('check_ins').select('person_id, pub_id').then(unwrap),
    supabase.from('people').select('id, name').then(unwrap),
  ]);
  const names = new Map(people?.map(({ id, name }) => [id, name]));
  return (checkIns ?? [])
    .flatMap(({ person_id, pub_id }) => {
      const name = names.get(person_id);
      // Someone who left between the two questions has no name here any more.
      if (name === undefined) return [];
      return { personId: person_id, name, isMe: person_id === session?.user.id, pubId: pub_id };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'en-GB'));
}

/** Checks in, and out of anywhere else. False for someone who is not on a night. */
export async function checkIn(pubId: string): Promise<boolean> {
  return unwrap(await supabase.rpc('check_in', { pub_id: pubId })) as boolean;
}

export async function checkOut() {
  unwrap(await supabase.rpc('check_out'));
}
