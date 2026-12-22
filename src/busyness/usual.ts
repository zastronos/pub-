import type { Average, Level, Note, Slot } from '../data/notes';
import { levelName, noteAge } from './busyness';
import { BANDS, DAY_STARTS, DAYS, FRIDAY, GUIDE, POPULAR, SATURDAY } from './constants';

const clock = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  hour: 'numeric',
  hourCycle: 'h23',
  timeZone: 'Europe/London',
});

/** Which part of the week it is, or undefined when the pubs are taken to be shut. */
export function slotAt(now: Date): Slot | undefined {
  const parts = new Map(clock.formatToParts(now).map(({ type, value }) => [type, value]));
  const hour = Number(parts.get('hour'));
  const today = DAYS.indexOf(parts.get('weekday') ?? '');
  const band = BANDS.find(({ from, to }) => hour >= from && hour < to)?.band;
  if (!band) return undefined;
  return { band, day: hour < DAY_STARTS ? today || DAYS.length : today + 1 };
}

function guideLevel(pubId: string, { day, band }: Slot): Level {
  const guide = GUIDE[POPULAR.has(pubId) ? 'popular' : 'other'];
  if (band === 'night' && (day === FRIDAY || day === SATURDAY)) return guide.peak;
  // The weekend starts on Friday evening.
  return day > FRIDAY || (day === FRIDAY && band !== 'day') ? guide.weekend : guide.week;
}

export interface Usual {
  level: Level;
  /** True when it comes from enough past notes, and false when it is only our guide. */
  isAverage: boolean;
}

/** How busy a pub usually is at one time of the week. */
export function usualAt(pubId: string, slot: Slot, averages: Average[] = []): Usual {
  const average = averages.find(
    (one) => one.pubId === pubId && one.day === slot.day && one.band === slot.band,
  );
  return { level: average?.level ?? guideLevel(pubId, slot), isAverage: !!average };
}

/** How busy a pub usually is at this time, or undefined when it is probably shut. */
export function usualNow(pubId: string, averages?: Average[], now = new Date()) {
  const slot = slotAt(now);
  return slot && usualAt(pubId, slot, averages);
}

/** How busy a pub is in a few words. What someone has said always beats what is usual. */
export function busyLine(note: Note | undefined, usual: Usual | undefined): string {
  if (note) {
    const people = note.people > 1 ? ` (${note.people} people)` : '';
    return `${levelName(note.level)}${people}, ${noteAge(note)}`;
  }
  return usual ? `Usually ${levelName(usual.level).toLowerCase()}` : '';
}
