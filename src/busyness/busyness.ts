import type { Level, Note } from '../data/notes';
import { FRESH_MINUTES, LEVELS, MINUTE } from './constants';

const minutesOld = ({ notedAt }: Note, now: Date) =>
  Math.max(0, Math.floor((now.getTime() - notedAt.getTime()) / MINUTE));

/** Recent enough to go by. An older note still shows, but faded. */
export function isFresh(note: Note, now = new Date()): boolean {
  return minutesOld(note, now) < FRESH_MINUTES;
}

export function noteAge(note: Note, now = new Date()): string {
  const minutes = minutesOld(note, now);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.floor(minutes / 60)} hr ago`;
}

export const levelName = (level: Level) => LEVELS[level]?.name ?? '';
