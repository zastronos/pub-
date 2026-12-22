import './votes.css';
import type { Night } from '../data/membership';
import type { Pub } from '../data/pubs';
import type { PubFacts } from '../data/usePubFacts';
import { useVote } from '../data/useVote';
import { clearVote, startVote } from '../data/votes';
import { Problem } from '../ui/Problem';
import { Ballot } from './Ballot';
import { suggestions } from './tally';
import { useVoteAction } from './useVoteAction';
import { Winner } from './Winner';

interface Props {
  night: Night;
  pubs: Pub[];
  facts: PubFacts;
}

/** Where friends on a night choose a pub together. */
export function VoteCard({ night, pubs, facts }: Props) {
  const { data: vote, failed, refresh } = useVote();
  const { busy, problem, act } = useVoteAction(refresh);
  const { prices, notes } = facts;
  // Starting without them would suggest the wrong pubs.
  const isReady = pubs.length > 0 && !!prices.data && !!notes.data;

  function start() {
    if (!prices.data || !notes.data) return;
    const ids = suggestions(pubs, prices.data, notes.data).map(({ id }) => id);
    act(() => startVote(ids));
  }

  return (
    <section className="card" aria-labelledby="vote-title">
      <h2 id="vote-title">Where tonight?</h2>
      {vote === undefined ? (
        <p role="status">{failed ? 'The vote could not load. Trying again…' : 'Loading…'}</p>
      ) : null}
      {vote === null ? (
        <>
          <p>Vote on a pub together. It starts with the four cheapest, and anyone can add more.</p>
          <button type="button" className="primary" disabled={busy || !isReady} onClick={start}>
            Start a vote
          </button>
        </>
      ) : null}
      {vote && !vote.winnerId ? (
        <Ballot
          options={vote.options}
          pubs={pubs}
          facts={facts}
          night={night}
          busy={busy}
          act={act}
        />
      ) : null}
      {vote?.winnerId ? (
        <Winner
          pub={pubs.find(({ id }) => id === vote.winnerId)}
          canClear={night.isMyCall}
          busy={busy}
          onClear={() => act(clearVote)}
        />
      ) : null}
      <Problem>{problem}</Problem>
    </section>
  );
}
