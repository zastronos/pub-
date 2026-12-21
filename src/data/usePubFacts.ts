import { loadNotes, type Notes } from './notes';
import { loadPrices, type Prices } from './prices';
import { useServerData, type ServerData } from './useServerData';

/** What friends have added about the pubs. */
export interface PubFacts {
  prices: ServerData<Prices>;
  notes: ServerData<Notes>;
}

/** Every pub's price and busyness, kept up to date as friends add them. */
export function usePubFacts(): PubFacts {
  return { prices: useServerData(loadPrices), notes: useServerData(loadNotes) };
}
