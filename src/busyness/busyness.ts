import type { Level, Note, Source } from '../data/notes';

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

const MINUTE = 60 * 1000;

const minutesOld = ({ notedAt }: Note, now: Date) =>
  Math.max(0, Math.floor((now.getTime() - notedAt.getTime()) / MINUTE));

/** Within the last hour. An older note still shows, but faded. */
export function isFresh(note: Note, now = new Date()): boolean {
  return minutesOld(note, now) < 60;
}

export function noteAge(note: Note, now = new Date()): string {
  const minutes = minutesOld(note, now);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.floor(minutes / 60)} hr ago`;
}

export const levelName = (level: Level) => LEVELS[level]?.name ?? '';
