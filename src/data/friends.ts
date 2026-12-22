import type { Person } from './membership';
import { supabase } from './supabase';
import { unwrap } from './unwrap';

export interface Friend extends Person {
  isMe: boolean;
}

/** This person and everyone on their night, by ID. Row level security leaves out anyone else. */
export async function loadFriends(): Promise<ReadonlyMap<string, Friend>> {
  const [{ session }, people] = await Promise.all([
    supabase.auth.getSession().then(unwrap),
    supabase.from('people').select('id, name').then(unwrap),
  ]);
  const me = session?.user.id;
  return new Map(people?.map((person) => [person.id, { ...person, isMe: person.id === me }]));
}

export const byName = (a: Person, b: Person) => a.name.localeCompare(b.name, 'en-GB');
