import type { Notes } from '../data/notes';
import type { Prices } from '../data/prices';
import type { Pub } from '../data/pubs';
import type { VoteOption } from '../data/votes';
import { busiestFirst, cheapestFirst } from '../pubs/order';
import { STARTING_OPTIONS } from './constants';

/** The pubs to start a vote with: the cheapest, and the busiest of those when prices match. */
export function suggestions(pubs: Pub[], prices: Prices, notes: Notes): Pub[] {
  // Sorting by price second keeps the busiest first within each price.
  const busiest = busiestFirst(pubs, notes).pubs;
  return cheapestFirst(busiest, prices).pubs.slice(0, STARTING_OPTIONS);
}

/** The pubs with the most votes. More than one is a tie, and none means nobody has voted. */
export function leaders(options: VoteOption[]): string[] {
  const most = Math.max(...options.map(({ voters }) => voters.length));
  if (most <= 0) return [];
  return options.filter(({ voters }) => voters.length === most).map(({ pubId }) => pubId);
}
