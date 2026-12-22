import './busyness.css';
import type { Membership } from '../data/membership';
import type { Average, Note, Notes } from '../data/notes';
import type { ServerData } from '../data/useServerData';
import { isFresh, levelName, noteAge } from './busyness';
import { SOURCES } from './constants';
import { Glass } from './Glass';
import { NoteForm } from './NoteForm';
import { usualNow, type Usual } from './usual';
import { UsualWeek } from './UsualWeek';

interface Props {
  pubId: string;
  notes: ServerData<Notes>;
  averages: Average[] | undefined;
  membership: Membership;
}

/** How busy one pub is, with a way to say so. */
export function BusyCard({ pubId, notes, averages, membership }: Props) {
  const { data, failed, refresh } = notes;
  const note = data?.get(pubId);
  return (
    <section className="card" aria-labelledby="busy-title">
      <h2 id="busy-title">How busy is it?</h2>
      {data ? (
        <>
          {note ? (
            <BusyNow note={note} membership={membership} />
          ) : (
            <UsualNow usual={usualNow(pubId, averages)} />
          )}
          <UsualWeek pubId={pubId} averages={averages} />
          <NoteForm pubId={pubId} onChange={refresh} />
        </>
      ) : (
        <p role="status">{failed ? 'The notes could not load. Trying again…' : 'Loading…'}</p>
      )}
    </section>
  );
}

interface NowProps {
  note: Note;
  membership: Membership;
}

function BusyNow({ note, membership }: NowProps) {
  const meaning = SOURCES.find(({ source }) => source === note.source)?.meaning;
  const newest = `${noteAge(note)}, from ${authorName(note, membership)} (${meaning})`;
  return (
    <div className="latest-note">
      <Glass level={note.level} look={isFresh(note) ? 'now' : 'old'} />
      <p>
        <strong>{levelName(note.level)}</strong>
        <span className="quiet">
          {note.people === 1
            ? newest
            : `The average of what ${note.people} people said. Newest: ${levelName(note.latestLevel).toLowerCase()}, ${newest}.`}
        </span>
      </p>
    </div>
  );
}

function UsualNow({ usual }: { usual: Usual | undefined }) {
  return (
    <>
      {usual ? (
        <div className="latest-note">
          <Glass level={usual.level} look="usual" />
          <p>
            <strong>Usually {levelName(usual.level).toLowerCase()}</strong>
            <span className="quiet">
              {usual.isAverage
                ? 'The average of past notes at this time'
                : 'Our guess for this time'}
            </span>
          </p>
        </div>
      ) : null}
      <p className="quiet">Nobody has said in the last 3 hours.</p>
    </>
  );
}

function authorName({ authorId }: Note, { me, night }: Membership): string {
  if (authorId === me.id) return 'you';
  return night?.people.find(({ id }) => id === authorId)?.name ?? 'someone';
}
