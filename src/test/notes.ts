import type { Note } from '../data/notes';

/** A note that one person has just added, unless told otherwise. */
export function note(details: Partial<Note> = {}): Note {
  const level = details.level ?? 2;
  return {
    level,
    people: 1,
    latestLevel: level,
    source: 'there',
    notedAt: new Date(),
    authorId: null,
    ...details,
  };
}
