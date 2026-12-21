import { AccountCard } from '../account/AccountCard';
import type { CheckIn } from '../data/checkIns';
import type { Pub } from '../data/pubs';
import { JoinForm } from './JoinForm';
import type { Membership } from '../data/membership';
import { NightCard } from './NightCard';
import { StartNightCard } from './StartNightCard';
import { Header } from '../ui/Header';

interface Props {
  membership: Membership;
  /** From an invite link, if that is what opened this screen. */
  code: string | null;
  pubs: Pub[];
  checkIns: CheckIn[];
  onJoined: () => Promise<void>;
  onChange: () => Promise<void>;
}

export function NightScreen({ membership, code, pubs, checkIns, onJoined, onChange }: Props) {
  const { me, night } = membership;
  // Someone on a night can still open a friend's link to move to that one.
  const invitedElsewhere = code !== null && code !== night?.code;
  return (
    <>
      <Header title="Tonight">Only people with your link can see this.</Header>
      {invitedElsewhere || !night ? (
        <JoinForm key={code} code={code} needsName={false} onJoined={onJoined} />
      ) : null}
      {night ? (
        <NightCard
          key={night.code}
          me={me}
          night={night}
          pubs={pubs}
          checkIns={checkIns}
          onChange={onChange}
        />
      ) : (
        <StartNightCard onChange={onChange} />
      )}
      <AccountCard me={me} onChange={onChange} />
    </>
  );
}
