import { supabase } from './supabase';
import { unwrap } from './unwrap';

/** From dead to rammed. */
export type Level = 0 | 1 | 2 | 3;
/** How someone knows: they were there, they phoned the pub, or they heard. */
export type Source = 'there' | 'phoned' | 'heard';

/** How busy a pub is now, going by the last three hours. */
export interface Note {
  /** The average, where newer notes count for more. */
  level: Level;
  /** How many people the average is from. */
  people: number;
  /** The rest is about the newest note. */
  latestLevel: Level;
  source: Source;
  notedAt: Date;
  /** Null unless this person wrote it, or someone on their night did. */
  authorId: string | null;
}

/** Only the pubs that someone has said something about, by the pub's ID. */
export type Notes = ReadonlyMap<string, Note>;

export async function loadNotes(): Promise<Notes> {
  const rows = unwrap(
    await supabase
      .from('busy_now')
      .select('pub_id, level, people, latest_level, source, noted_at, author_id'),
  );
  return new Map(
    rows?.map(({ pub_id, latest_level, noted_at, author_id, ...rest }) => [
      pub_id,
      {
        ...rest,
        latestLevel: latest_level,
        notedAt: new Date(noted_at),
        authorId: author_id,
      },
    ]),
  );
}

/** Part of a day at the pub. Late is after midnight. */
export type Band = 'day' | 'evening' | 'night' | 'late';

export interface Slot {
  /** From 1 for Monday to 7 for Sunday. */
  day: number;
  band: Band;
}

/** How busy a pub is on average at one time of the week. */
export interface Average extends Slot {
  pubId: string;
  level: Level;
}

/** The averages for every pub and time that has had enough notes. */
export async function loadAverages(): Promise<Average[]> {
  const rows = unwrap(await supabase.from('usual_notes').select('pub_id, day, band, level'));
  return (rows ?? []).map(({ pub_id, ...average }) => ({ pubId: pub_id, ...average }));
}

/** Adds a note, and gives back the ID that can undo it. */
export async function addNote(pubId: string, level: Level, source: Source): Promise<string> {
  return unwrap(await supabase.rpc('add_note', { pub_id: pubId, level, source })) as string;
}

/** Takes back a note. False when it is too late, which is ten minutes after it was added. */
export async function undoNote(noteId: string): Promise<boolean> {
  return unwrap(await supabase.rpc('undo_note', { note_id: noteId })) as boolean;
}
