import { AccountCard } from '../account/AccountCard';
import { JoinForm } from './JoinForm';
import type { Membership } from '../data/membership';
import { NightCard } from './NightCard';
import { StartNightCard } from './StartNightCard';
import { Header } from '../ui/Header';

interface Props {
  membership: Membership;
  /** From an invite link, if that is what opened this screen. */
  code: string | null;
  onJoined: () => Promise<void>;
  onChange: () => Promise<void>;
}

export function NightScreen({ membership: { me, night }, code, onJoined, onChange }: Props) {
  // Someone on a night can still open a friend's link to move to that one.
  const invitedElsewhere = code !== null && code !== night?.code;
  return (
    <>
      <Header title="Tonight">Only people with your link can see this.</Header>
      {invitedElsewhere || !night ? (
        <JoinForm key={code} code={code} needsName={false} onJoined={onJoined} />
      ) : null}
      {night ? (
        <NightCard key={night.code} me={me} night={night} onChange={onChange} />
      ) : (
        <StartNightCard onChange={onChange} />
      )}
      <AccountCard me={me} onChange={onChange} />
    </>
  );
}
