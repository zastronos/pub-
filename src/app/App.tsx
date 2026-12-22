import { useState } from 'react';
import type { Membership } from '../data/membership';
import { NightScreen } from '../night/NightScreen';
import { PubScreen } from '../pubs/PubScreen';
import type { Order } from '../pubs/order';
import { ListScreen, MapScreen } from '../pubs/PubsScreen';
import { links, readRoute, type Route } from './route';
import { Header } from '../ui/Header';
import { Offline } from '../ui/Offline';
import { useHash } from './useHash';
import { useMembership } from '../data/useMembership';
import { usePubFacts } from '../data/usePubFacts';
import { usePubs } from '../data/usePubs';
import { Welcome } from '../welcome/Welcome';

export function App() {
  const { membership, failed, refresh } = useMembership();
  const [hash, replaceHash] = useHash();
  const route = readRoute(hash);

  const onJoined = async () => {
    replaceHash(links.night);
    await refresh();
  };

  if (!membership) {
    const code = route.screen === 'night' ? route.code : null;
    return (
      <main className="screen">
        <Header title="Wishaw pubs">Pick a pub with your friends.</Header>
        {membership === null ? <Welcome key={code} code={code} onJoined={onJoined} /> : null}
        {membership === undefined && failed ? <Offline onRetry={refresh} /> : null}
        {membership === undefined && !failed ? <p role="status">Loading…</p> : null}
      </main>
    );
  }
  return (
    <>
      <main className="screen">
        {failed ? (
          <p className="card" role="status">
            No connection. This may be out of date.
          </p>
        ) : null}
        <MemberScreen
          route={route}
          membership={membership}
          onJoined={onJoined}
          onChange={refresh}
        />
      </main>
      <nav className="tabs" aria-label="Main">
        <a href={links.pubs} aria-current={route.screen === 'night' ? undefined : 'page'}>
          Pubs
        </a>
        <a href={links.night} aria-current={route.screen === 'night' ? 'page' : undefined}>
          Tonight
        </a>
      </nav>
    </>
  );
}

interface MemberProps {
  route: Route;
  membership: Membership;
  onJoined: () => Promise<void>;
  onChange: () => Promise<void>;
}

function MemberScreen({ route, membership, onJoined, onChange }: MemberProps) {
  const { pubs, failed, retry } = usePubs();
  const facts = usePubFacts();
  // Kept here so that it stays the same after a look at one of the pubs.
  const [order, setOrder] = useState<Order>('name');

  if (route.screen === 'night') {
    return (
      <NightScreen
        membership={membership}
        code={route.code}
        pubs={pubs ?? []}
        facts={facts}
        onJoined={onJoined}
        onChange={onChange}
      />
    );
  }
  if (!pubs) {
    return (
      <>
        <Header title="Pubs" />
        {failed ? <Offline onRetry={retry} /> : <p role="status">Loading…</p>}
      </>
    );
  }
  if (route.screen === 'pub') {
    return (
      <PubScreen
        pub={pubs.find((pub) => pub.id === route.id)}
        facts={facts}
        membership={membership}
      />
    );
  }
  if (route.screen === 'map') return <MapScreen pubs={pubs} facts={facts} />;
  return (
    <ListScreen view={route.screen} pubs={pubs} facts={facts} order={order} onOrder={setOrder} />
  );
}
