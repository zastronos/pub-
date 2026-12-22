import { supabase } from './supabase';
import { unwrap } from './unwrap';

export interface Amenity {
  name: string;
  /** Something that makes this one pub worth the trip. */
  isSpecial: boolean;
}

/** What each pub has, by the pub's ID. Special ones come first, and then the first to be added. */
export type Amenities = ReadonlyMap<string, Amenity[]>;

export async function loadAmenities(): Promise<Amenities> {
  const rows = unwrap(
    await supabase
      .from('amenities')
      .select('pub_id, name, is_special')
      .order('is_special', { ascending: false })
      .order('added_at'),
  );
  const amenities = new Map<string, Amenity[]>();
  for (const { pub_id, name, is_special } of rows ?? []) {
    amenities.set(pub_id, [...(amenities.get(pub_id) ?? []), { name, isSpecial: is_special }]);
  }
  return amenities;
}

/** Adds an amenity. False when the pub has it already, or has no room for more. */
export async function addAmenity(pubId: string, { name, isSpecial }: Amenity): Promise<boolean> {
  return unwrap(
    await supabase.rpc('add_amenity', { pub_id: pubId, name, is_special: isSpecial }),
  ) as boolean;
}

/** Removes an amenity. False when it was gone already. */
export async function removeAmenity(pubId: string, name: string): Promise<boolean> {
  return unwrap(await supabase.rpc('remove_amenity', { pub_id: pubId, name })) as boolean;
}
