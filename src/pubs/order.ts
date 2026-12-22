import type { Average, Notes } from '../data/notes';
import type { Prices } from '../data/prices';
import type { Pub } from '../data/pubs';
import { isFresh } from '../busyness/busyness';
import { usualNow } from '../busyness/usual';
import { ESTIMATE } from '../prices/constants';

export type Order = 'name' | 'cheapest' | 'busiest';

export interface Arranged {
  pubs: Pub[];
  /** The ones worth picking out at the top, if any. */
  best: Pub[];
}

/** Puts pubs in order of price. Where they are equal, a real price goes before an estimate. */
export function cheapestFirst(pubs: Pub[], prices: Prices): Arranged {
  // Half a penny is enough to settle a tie, because real prices are whole pennies.
  const pence = (pub: Pub) => prices.get(pub.id)?.pence ?? ESTIMATE + 0.5;
  const sorted = [...pubs].sort((a, b) => pence(a) - pence(b));
  // An estimate is never called the cheapest, so there is no best when one comes first.
  const lowest = sorted[0] && prices.get(sorted[0].id)?.pence;
  return { pubs: sorted, best: sorted.filter((pub) => lowest && pence(pub) === lowest) };
}

/**
 * Puts pubs with a note from the last hour first, then older notes. The rest follow in order of how
 * busy they usually are, because a guess never goes above what someone has said.
 */
export function busiestFirst(
  pubs: Pub[],
  notes: Notes,
  averages?: Average[],
  now = new Date(),
): Arranged {
  const rank = (pub: Pub) => {
    const note = notes.get(pub.id);
    if (!note) return usualNow(pub.id, averages, now)?.level ?? -1;
    return note.level + (isFresh(note, now) ? 20 : 10);
  };
  const time = (pub: Pub) => notes.get(pub.id)?.notedAt.getTime() ?? 0;
  const sorted = [...pubs].sort((a, b) => rank(b) - rank(a) || time(b) - time(a));
  // Nowhere is "the busiest" on an evening when every pub is quiet.
  const best = sorted.slice(0, 1).filter((pub) => rank(pub) >= 22);
  return { pubs: sorted, best };
}
