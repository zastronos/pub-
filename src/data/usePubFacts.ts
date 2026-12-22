import { loadAmenities, type Amenities } from './amenities';
import { loadCheckIns, type CheckIn } from './checkIns';
import { REFRESH_AVERAGES_EVERY } from './constants';
import { loadAverages, loadNotes, type Average, type Notes } from './notes';
import { loadPrices, type Prices } from './prices';
import { useServerData, type ServerData } from './useServerData';

/** What friends have added about the pubs. */
export interface PubFacts {
  prices: ServerData<Prices>;
  notes: ServerData<Notes>;
  /** How busy the pubs usually are, where enough notes say. */
  averages: ServerData<Average[]>;
  amenities: ServerData<Amenities>;
  /** Only from this person's night. */
  checkIns: ServerData<CheckIn[]>;
}

/** Kept up to date as friends add things. */
export function usePubFacts(): PubFacts {
  return {
    prices: useServerData(loadPrices),
    notes: useServerData(loadNotes),
    averages: useServerData(loadAverages, REFRESH_AVERAGES_EVERY),
    amenities: useServerData(loadAmenities),
    checkIns: useServerData(loadCheckIns),
  };
}
