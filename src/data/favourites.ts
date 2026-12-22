import { supabase } from './supabase';
import { unwrap } from './unwrap';

/** The pub IDs saved to this person's account. */
export async function loadFavourites(): Promise<string[]> {
  return unwrap(await supabase.rpc('my_favourites')) ?? [];
}

/** Replaces the pub IDs saved to this person's account. */
export async function saveFavourites(pubIds: string[]) {
  unwrap(await supabase.rpc('save_favourites', { pub_ids: pubIds }));
}
