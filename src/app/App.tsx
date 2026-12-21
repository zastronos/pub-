import { useState } from 'react';
import type { Membership } from '../data/membership';
import { NightScreen } from '../night/NightScreen';
import { PubScreen } from '../pubs/PubScreen';
import { ListScreen, MapScreen } from '../pubs/PubsScreen';
import { links, readRoute, type Route } from './route';
import { Header } from '../ui/Header';
import { Offline } from '../ui/Offline';
import { useHash } from './useHash';
import { useMembership } from '../data/useMembership';
import { usePrices } from '../data/usePrices';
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
  const prices = usePrices();
  // Kept here so that it is still on after a look at one of the pubs.
  const [cheapest, setCheapest] = useState(false);

  if (route.screen === 'night') {
    return (
      <NightScreen
        membership={membership}
        code={route.code}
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
    return <PubScreen pub={pubs.find((pub) => pub.id === route.id)} prices={prices} />;
  }
  if (route.screen === 'map') return <MapScreen pubs={pubs} prices={prices.data} />;
  return <ListScreen pubs={pubs} prices={prices} cheapest={cheapest} onCheapest={setCheapest} />;
}
