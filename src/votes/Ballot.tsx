import type { Night } from '../data/membership';
import type { Pub } from '../data/pubs';
import type { PubFacts } from '../data/usePubFacts';
import { castVote, type VoteOption } from '../data/votes';
import { busyLine, usualNow } from '../busyness/usual';
import { AddPub } from './AddPub';
import { CloseVote } from './CloseVote';
import { MOST_OPTIONS } from './constants';
import { OptionButton } from './OptionButton';
import type { Act } from './useVoteAction';

interface Props {
  options: VoteOption[];
  pubs: Pub[];
  facts: PubFacts;
  night: Night;
  busy: boolean;
  act: Act;
}

/** A vote that is still open. */
export function Ballot({ options, pubs, facts, night, busy, act }: Props) {
  const pubFor = new Map(pubs.map((pub) => [pub.id, pub]));
  const others = pubs.filter(({ id }) => !options.some(({ pubId }) => pubId === id));

  return (
    <>
      <p className="quiet">Tap a pub to vote. Tap it again to take your vote back.</p>
      <ul className="vote-options">
        {options.map(({ pubId, voters }) => {
          const pub = pubFor.get(pubId);
          const isMine = voters.some(({ isMe }) => isMe);
          return pub ? (
            <li key={pubId}>
              <OptionButton
                pub={pub}
                price={facts.prices.data?.get(pubId)}
                busyness={busyLine(
                  facts.notes.data?.get(pubId),
                  usualNow(pubId, facts.averages.data),
                )}
                voters={voters}
                isMine={isMine}
                busy={busy}
                onVote={() => act(() => castVote(isMine ? null : pubId))}
              />
            </li>
          ) : null;
        })}
      </ul>
      {options.length < MOST_OPTIONS ? <AddPub pubs={others} busy={busy} act={act} /> : null}
      {night.isMyCall ? (
        <CloseVote options={options} pubFor={pubFor} busy={busy} act={act} />
      ) : (
        <p className="quiet">Whoever made the link closes the vote.</p>
      )}
    </>
  );
}
