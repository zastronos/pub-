import { supabase } from './supabase';
import { unwrap } from './unwrap';

export interface Price {
  pence: number;
  notedAt: Date;
}

/** The newest price for each pub that has one, by the pub's ID. */
export type Prices = ReadonlyMap<string, Price>;

export async function loadPrices(): Promise<Prices> {
  const rows = unwrap(await supabase.from('latest_prices').select('pub_id, pence, noted_at'));
  return new Map(
    rows?.map(({ pub_id, pence, noted_at }) => [pub_id, { pence, notedAt: new Date(noted_at) }]),
  );
}

/** Adds a price, and gives back the ID that can undo it. */
export async function addPrice(pubId: string, pence: number): Promise<string> {
  return unwrap(await supabase.rpc('add_price', { pub_id: pubId, pence })) as string;
}

/** Takes back a price. False when it is too late, which is ten minutes after it was added. */
export async function undoPrice(priceId: string): Promise<boolean> {
  return unwrap(await supabase.rpc('undo_price', { price_id: priceId })) as boolean;
}
