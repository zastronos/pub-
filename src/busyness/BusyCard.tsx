import './busyness.css';
import type { Membership } from '../data/membership';
import type { Note, Notes } from '../data/notes';
import type { ServerData } from '../data/useServerData';
import { isFresh, levelName, noteAge } from './busyness';
import { SOURCES } from './constants';
import { Glass } from './Glass';
import { NoteForm } from './NoteForm';

interface Props {
  pubId: string;
  notes: ServerData<Notes>;
  membership: Membership;
}

/** How busy one pub is, with a way to say so. */
export function BusyCard({ pubId, notes: { data, failed, refresh }, membership }: Props) {
  return (
    <section className="card" aria-labelledby="busy-title">
      <h2 id="busy-title">How busy is it?</h2>
      {data ? (
        <>
          <LatestNote note={data.get(pubId)} membership={membership} />
          <NoteForm pubId={pubId} onChange={refresh} />
        </>
      ) : (
        <p role="status">{failed ? 'The notes could not load. Trying again…' : 'Loading…'}</p>
      )}
    </section>
  );
}

interface LatestProps {
  note: Note | undefined;
  membership: Membership;
}

function LatestNote({ note, membership }: LatestProps) {
  if (!note) return <p className="quiet">Nobody has said in the last 3 hours.</p>;
  const meaning = SOURCES.find(({ source }) => source === note.source)?.meaning;
  return (
    <div className="latest-note">
      <Glass level={note.level} faded={!isFresh(note)} />
      <p>
        <strong>{levelName(note.level)}</strong>
        <span className="quiet">
          {noteAge(note)}, from {authorName(note, membership)} ({meaning})
        </span>
      </p>
    </div>
  );
}

function authorName({ authorId }: Note, { me, night }: Membership): string {
  if (authorId === me.id) return 'you';
  return night?.people.find(({ id }) => id === authorId)?.name ?? 'someone';
}
