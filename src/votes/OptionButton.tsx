import type { Friend } from '../data/friends';
import type { Price } from '../data/prices';
import type { Pub } from '../data/pubs';
import { PriceTag } from '../prices/PriceTag';

interface Props {
  pub: Pub;
  price: Price | undefined;
  /** How busy it is, in a few words. */
  busyness: string;
  voters: Friend[];
  isMine: boolean;
  busy: boolean;
  onVote: () => void;
}

export function OptionButton({ pub, price, busyness, voters, isMine, busy, onVote }: Props) {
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
        {busyness ? <span className="quiet">{busyness}</span> : null}
        <span className="quiet">{names || 'No votes yet'}</span>
      </span>
      <PriceTag price={price} />
    </button>
  );
}
