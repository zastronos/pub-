import type { Friend } from '../data/friends';
import type { Note } from '../data/notes';
import type { Price } from '../data/prices';
import type { Pub } from '../data/pubs';
import { levelName, noteAge } from '../busyness/busyness';
import { PriceTag } from '../prices/PriceTag';

interface Props {
  pub: Pub;
  price: Price | undefined;
  note: Note | undefined;
  voters: Friend[];
  isMine: boolean;
  busy: boolean;
  onVote: () => void;
}

export function OptionButton({ pub, price, note, voters, isMine, busy, onVote }: Props) {
  const names = voters.map(({ name, isMe }) => (isMe ? 'You' : name)).join(', ');
  return (
    <button
      type="button"
      className="vote-option"
      aria-pressed={isMine}
      disabled={busy}
      onClick={onVote}
    >
      <span className="vote-count">
        {voters.length}
        <span className="unseen"> {voters.length === 1 ? 'vote' : 'votes'}</span>
      </span>
      <span className="pub-name">
        <strong>{pub.name}</strong>
        {note ? (
          <span className="quiet">
            {levelName(note.level)}, {noteAge(note)}
          </span>
        ) : null}
        <span className="quiet">{names || 'No votes yet'}</span>
      </span>
      <PriceTag price={price} />
    </button>
  );
}
