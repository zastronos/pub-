import './pubs.css';
import { lazy, Suspense } from 'react';
import type { Pub } from '../data/pubs';
import { PubRow } from './PubRow';
import { links } from '../app/route';
import { Header } from '../ui/Header';

// The map code is bigger than the rest of the app put together, so it waits until it is wanted.
const PubMap = lazy(() => import('./PubMap'));

export function PubsScreen({ pubs, view }: { pubs: Pub[]; view: 'list' | 'map' }) {
  return (
    <>
      <Header title="Pubs">{`${pubs.length} in and around Wishaw`}</Header>
      <nav className="switch" aria-label="View">
        <a href={links.pubs} aria-current={view === 'list' ? 'page' : undefined}>
          List
        </a>
        <a href={links.map} aria-current={view === 'map' ? 'page' : undefined}>
          Map
        </a>
      </nav>
      {view === 'map' ? (
        <Suspense fallback={<p role="status">Loading the map…</p>}>
          <PubMap pubs={pubs} />
        </Suspense>
      ) : (
        <ul className="pubs">
          {pubs.map((pub) => (
            <li key={pub.id}>
              <PubRow pub={pub} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
