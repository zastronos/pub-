import type { Band, Level, Source } from '../data/notes';

export const LEVELS: { level: Level; name: string }[] = [
  { level: 0, name: 'Dead' },
  { level: 1, name: 'Quiet' },
  { level: 2, name: 'Busy' },
  { level: 3, name: 'Rammed' },
];

export const SOURCES: { source: Source; label: string; meaning: string }[] = [
  { source: 'there', label: 'I’m there', meaning: 'there at the time' },
  { source: 'phoned', label: 'Phoned', meaning: 'phoned the pub' },
  { source: 'heard', label: 'Heard', meaning: 'second-hand' },
];

export const MINUTE = 60 * 1000;
/** How long a note counts as recent. The database drops notes after three hours. */
export const FRESH_MINUTES = 60;

/** How far down the drawing of a glass the beer starts, from dead to rammed. */
export const GLASS_TOPS = [25, 19, 11, 4];
export const GLASS_BOTTOM = 30;

// The guide to how busy pubs usually are, for when nobody has said. -------------------------------

/** The busiest pubs in Wishaw. Every other pub goes by `other` below. */
export const POPULAR = new Set(['wishaw-malt', 'commercial-hotel', 'girdwoods']);

/** The usual level at the busiest times, the rest of the weekend, and the rest of the week. */
export const GUIDE: Record<'popular' | 'other', Record<'peak' | 'weekend' | 'week', Level>> = {
  popular: { peak: 3, weekend: 2, week: 1 },
  other: { peak: 2, weekend: 1, week: 0 },
};

/**
 * The hours each part of the day covers, in Wishaw. `to` is not included. At any other time the
 * pubs are taken to be shut. supabase/migrations/20261222060000_usual_notes.sql has these too.
 */
export const BANDS: { band: Band; from: number; to: number; name: string }[] = [
  { band: 'day', from: 11, to: 17, name: '11am to 5pm' },
  { band: 'evening', from: 17, to: 20, name: '5pm to 8pm' },
  { band: 'night', from: 20, to: 24, name: '8pm to midnight' },
  { band: 'late', from: 0, to: 1, name: 'after midnight' },
];

/** After midnight is left out of the usual week, which keeps it small enough for a phone. */
export const WEEK_BANDS = BANDS.filter(({ band }) => band !== 'late');

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const FRIDAY = 5;
export const SATURDAY = 6;
/** Before this hour it is still the night before. */
export const DAY_STARTS = 6;
