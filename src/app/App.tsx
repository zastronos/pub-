import { AccountCard } from '../account/AccountCard';
import { useMembership } from '../data/useMembership';
import { JoinForm } from '../night/JoinForm';
import { NightCard } from '../night/NightCard';
import { StartNightCard } from '../night/StartNightCard';
import { useInviteCode } from '../night/useInviteCode';
import { Welcome } from '../welcome/Welcome';

export function App() {
  return (
    <main className="screen">
      <header>
        <h1>Wishaw pubs</h1>
        <p className="quiet">Pick a pub with your friends.</p>
      </header>
      <Content />
    </main>
  );
}

function Content() {
  const { membership, failed, refresh } = useMembership();
  const [code, clearCode] = useInviteCode();

  if (membership === undefined) {
    return failed ? <Offline onRetry={refresh} /> : <p role="status">Loading…</p>;
  }

  const onJoined = async () => {
    clearCode();
    await refresh();
  };
  if (membership === null) return <Welcome key={code} code={code} onJoined={onJoined} />;

  const { me, night } = membership;
  // Someone on a night can still open a friend's link to move to that one.
  const invitedElsewhere = code !== null && code !== night?.code;
  return (
    <>
      {failed ? (
        <p className="card" role="status">
          No connection. This may be out of date.
        </p>
      ) : null}
      {invitedElsewhere || !night ? (
        <JoinForm key={code} code={code} needsName={false} onJoined={onJoined} />
      ) : null}
      {night ? (
        <NightCard key={night.code} me={me} night={night} onChange={refresh} />
      ) : (
        <StartNightCard onChange={refresh} />
      )}
      <AccountCard me={me} onChange={refresh} />
    </>
  );
}

function Offline({ onRetry }: { onRetry: () => Promise<void> }) {
  return (
    <section className="card" role="alert">
      <h2>No connection</h2>
      <p>Check your signal and try again.</p>
      <button type="button" className="primary" onClick={onRetry}>
        Try again
      </button>
    </section>
  );
}
