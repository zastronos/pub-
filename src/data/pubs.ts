import { supabase } from './supabase';
import { unwrap } from './unwrap';

export interface Pub {
  id: string;
  name: string;
  area: string;
  address: string;
  postcode: string;
  latitude: number;
  longitude: number;
  position_is_exact: boolean;
}

/** Every pub, from A to Z. "The" does not count, so The Auld Hoose is under A. */
export async function loadPubs(): Promise<Pub[]> {
  const pubs = unwrap(
    await supabase
      .from('pubs')
      .select('id, name, area, address, postcode, latitude, longitude, position_is_exact'),
  );
  const sortName = (pub: Pub) => pub.name.replace(/^The /, '');
  return (pubs ?? []).sort((a, b) => sortName(a).localeCompare(sortName(b), 'en-GB'));
}
