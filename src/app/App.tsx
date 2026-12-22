import { useState } from 'react';
import { SignInCodeNotice } from '../account/SignInCodeNotice';
import { useNewSignInCode } from '../account/useNewSignInCode';
import type { Membership } from '../data/membership';
import { NightScreen } from '../night/NightScreen';
import { PubScreen } from '../pubs/PubScreen';
import type { Order } from '../pubs/order';
import { ListScreen, MapScreen } from '../pubs/PubsScreen';
import { links, readRoute, type Route } from './route';
import { Header } from '../ui/Header';
import { Offline } from '../ui/Offline';
import { Tabs } from '../ui/Tabs';
import { useHash } from './useHash';
import { useMembership } from '../data/useMembership';
import { useCopiedFavourites } from '../favourites/useCopiedFavourites';
import { usePubFacts } from '../data/usePubFacts';
import { usePubs } from '../data/usePubs';
import { Welcome } from '../welcome/Welcome';

export function App() {
  const { membership, failed, refresh } = useMembership();
  const [hash, replaceHash] = useHash();
  const route = readRoute(hash);
  const { newCode, makeNewCode, clearNewCode } = useNewSignInCode();

  const onJoined = async () => {
    replaceHash(links.night);
    await refresh();
  };

  if (!membership) {
    return (
      <Visitor
        code={route.screen === 'night' ? route.code : null}
        state={membership === null ? 'new' : failed ? 'offline' : 'loading'}
        onRetry={refresh}
        onJoined={() => makeNewCode().then(onJoined)}
        onSignedIn={() => {
          clearNewCode();
          return refresh();
        }}
      />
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
        {newCode ? <SignInCodeNotice code={newCode} onDone={clearNewCode} /> : null}
        <MemberScreen
          route={route}
          membership={membership}
          onJoined={onJoined}
          onChange={refresh}
        />
      </main>
      <Tabs onNight={route.screen === 'night'} />
    </>
  );
}

interface VisitorProps {
  code: string | null;
  state: 'new' | 'offline' | 'loading';
  onRetry: () => Promise<void>;
  onJoined: () => Promise<void>;
  onSignedIn: () => Promise<void>;
}

/** What to show until the app knows whose phone this is. */
function Visitor({ code, state, onRetry, onJoined, onSignedIn }: VisitorProps) {
  return (
    <main className="screen">
      <Header title="Wishaw pubs">Pick a pub with your friends.</Header>
      {state === 'new' ? (
        <Welcome key={code} code={code} onJoined={onJoined} onSignedIn={onSignedIn} />
      ) : null}
      {state === 'offline' ? <Offline onRetry={onRetry} /> : null}
      {state === 'loading' ? <p role="status">Loading…</p> : null}
    </main>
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
  useCopiedFavourites(membership.me.id);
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
