import type { Prices } from '../data/prices';
import type { Pub } from '../data/pubs';

/** The same limits as the database. */
export const LOWEST = 100;
export const HIGHEST = 1500;

/** What a pint is taken to cost until someone adds a real price. */
export const ESTIMATE = 420;

const DAY = 24 * 60 * 60 * 1000;

export function money(pence: number): string {
  return `£${(pence / 100).toFixed(2)}`;
}

/** Reads a price someone typed, such as "4", "4.2" or "£4.20". Null when it cannot be a price. */
export function readMoney(text: string): number | null {
  const [, pounds, pence = ''] = /^£?\s*(\d{1,2})(?:[.,](\d{1,2}))?$/.exec(text.trim()) ?? [];
  if (!pounds) return null;
  const total = Number(pounds) * 100 + Number(pence.padEnd(2, '0'));
  return total >= LOWEST && total <= HIGHEST ? total : null;
}

/** How old a price is, by the calendar: a price from last night is "yesterday". */
export function priceAge(notedAt: Date, now = new Date()): string {
  const midnight = (date: Date) => new Date(date).setHours(0, 0, 0, 0);
  // Rounded, because the day the clocks change is an hour longer or shorter.
  const days = Math.round((midnight(now) - midnight(notedAt)) / DAY);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days <= 30) return `${days} days ago`;
  return notedAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Puts pubs in order of price. Where they are equal, a real price goes before an estimate. */
export function cheapestFirst(pubs: Pub[], prices: Prices): Pub[] {
  // Half a penny is enough to settle a tie, because real prices are whole pennies.
  const pence = (pub: Pub) => prices.get(pub.id)?.pence ?? ESTIMATE + 0.5;
  return [...pubs].sort((a, b) => pence(a) - pence(b));
}
