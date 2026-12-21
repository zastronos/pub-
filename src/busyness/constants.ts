import type { Level, Source } from '../data/notes';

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
