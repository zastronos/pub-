import { loadAmenities, type Amenities } from './amenities';
import { loadCheckIns, type CheckIn } from './checkIns';
import { loadNotes, type Notes } from './notes';
import { loadPrices, type Prices } from './prices';
import { useServerData, type ServerData } from './useServerData';

/** What friends have added about the pubs. */
export interface PubFacts {
  prices: ServerData<Prices>;
  notes: ServerData<Notes>;
  amenities: ServerData<Amenities>;
  /** Only from this person's night. */
  checkIns: ServerData<CheckIn[]>;
}

/** Kept up to date as friends add things. */
export function usePubFacts(): PubFacts {
  return {
    prices: useServerData(loadPrices),
    notes: useServerData(loadNotes),
    amenities: useServerData(loadAmenities),
    checkIns: useServerData(loadCheckIns),
  };
}
