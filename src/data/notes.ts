import { supabase } from './supabase';
import { unwrap } from './unwrap';

/** From dead to rammed. */
export type Level = 0 | 1 | 2 | 3;
/** How someone knows: they were there, they phoned the pub, or they heard. */
export type Source = 'there' | 'phoned' | 'heard';

export interface Note {
  level: Level;
  source: Source;
  notedAt: Date;
  /** Null unless this person wrote it, or someone on their night did. */
  authorId: string | null;
}

/** The newest note from the last three hours for each pub that has one, by the pub's ID. */
export type Notes = ReadonlyMap<string, Note>;

export async function loadNotes(): Promise<Notes> {
  const rows = unwrap(
    await supabase.from('latest_notes').select('pub_id, level, source, noted_at, author_id'),
  );
  return new Map(
    rows?.map(({ pub_id, level, source, noted_at, author_id }) => [
      pub_id,
      { level, source, notedAt: new Date(noted_at), authorId: author_id },
    ]),
  );
}

/** Adds a note, and gives back the ID that can undo it. */
export async function addNote(pubId: string, level: Level, source: Source): Promise<string> {
  return unwrap(await supabase.rpc('add_note', { pub_id: pubId, level, source })) as string;
}

/** Takes back a note. False when it is too late, which is ten minutes after it was added. */
export async function undoNote(noteId: string): Promise<boolean> {
  return unwrap(await supabase.rpc('undo_note', { note_id: noteId })) as boolean;
}
