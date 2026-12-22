import { useState } from 'react';
import type { Pub } from '../data/pubs';
import { closeVote, type VoteOption } from '../data/votes';
import { leaders } from './tally';
import type { Act } from './useVoteAction';

interface Props {
  options: VoteOption[];
  pubFor: ReadonlyMap<string, Pub>;
  busy: boolean;
  act: Act;
}

/** Ends the vote. When pubs are tied, it asks which of them wins. */
export function CloseVote({ options, pubFor, busy, act }: Props) {
  const [asking, setAsking] = useState(false);
  const leading = leaders(options);
  const [first] = leading;

  if (asking && leading.length > 1) {
    return (
      <div className="confirm" role="group" aria-label="Break the tie">
        <p>It is a tie, so you decide.</p>
        {leading.map((id) => (
          <button
            key={id}
            type="button"
            className="primary"
            disabled={busy}
            onClick={() => act(() => closeVote(id))}
          >
            {pubFor.get(id)?.name}
          </button>
        ))}
        <button type="button" className="plain" onClick={() => setAsking(false)}>
          Keep voting
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      className="primary"
      disabled={busy || !first}
      onClick={() => {
        if (leading.length > 1) setAsking(true);
        else if (first) act(() => closeVote(first));
      }}
    >
      Close the vote
    </button>
  );
}
