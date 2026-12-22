import { AccountCard } from '../account/AccountCard';
import type { PubFacts } from '../data/usePubFacts';
import type { Pub } from '../data/pubs';
import { JoinForm } from './JoinForm';
import type { Membership } from '../data/membership';
import { NightCard } from './NightCard';
import { StartNightCard } from './StartNightCard';
import { VoteCard } from '../votes/VoteCard';
import { NotificationsCard } from '../notifications/NotificationsCard';
import { Header } from '../ui/Header';

interface Props {
  membership: Membership;
  /** From an invite link, if that is what opened this screen. */
  code: string | null;
  pubs: Pub[];
  facts: PubFacts;
  onJoined: () => Promise<void>;
  onChange: () => Promise<void>;
}

export function NightScreen({ membership, code, pubs, facts, onJoined, onChange }: Props) {
  const { me, night } = membership;
  // Someone on a night can still open a friend's link to move to that one.
  const invitedElsewhere = code !== null && code !== night?.code;
  return (
    <>
      <Header title="Tonight">Only people with your link can see this.</Header>
      {invitedElsewhere || !night ? <JoinForm key={code} code={code} onJoined={onJoined} /> : null}
      {night ? (
        <>
          <VoteCard key={`vote-${night.code}`} night={night} pubs={pubs} facts={facts} />
          <NotificationsCard />
          <NightCard
            key={`night-${night.code}`}
            me={me}
            night={night}
            pubs={pubs}
            checkIns={facts.checkIns.data ?? []}
            onChange={onChange}
          />
        </>
      ) : (
        <StartNightCard onStarted={onChange} />
      )}
      <AccountCard me={me} onChange={onChange} />
    </>
  );
}
