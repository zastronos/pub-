import './pubs.css';
import { lazy, Suspense } from 'react';
import type { Prices } from '../data/prices';
import type { Pub } from '../data/pubs';
import type { ServerData } from '../data/useServerData';
import { PubRow } from './PubRow';
import { links } from '../app/route';
import { cheapestFirst } from '../prices/prices';
import { Header } from '../ui/Header';

// The map code is bigger than the rest of the app put together, so it waits until it is wanted.
const PubMap = lazy(() => import('./PubMap'));

function PubsHeader({ count, view }: { count: number; view: 'list' | 'map' }) {
  return (
    <>
      <Header title="Pubs">{`${count} in and around Wishaw`}</Header>
      <nav className="switch" aria-label="View">
        <a href={links.pubs} aria-current={view === 'list' ? 'page' : undefined}>
          List
        </a>
        <a href={links.map} aria-current={view === 'map' ? 'page' : undefined}>
          Map
        </a>
      </nav>
    </>
  );
}

export function MapScreen({ pubs, prices }: { pubs: Pub[]; prices: Prices | undefined }) {
  return (
    <>
      <PubsHeader count={pubs.length} view="map" />
      <Suspense fallback={<p role="status">Loading the map…</p>}>
        <PubMap pubs={pubs} prices={prices} />
      </Suspense>
    </>
  );
}

interface ListProps {
  pubs: Pub[];
  prices: ServerData<Prices>;
  /** Whether the cheapest pubs come first, instead of A to Z. */
  cheapest: boolean;
  onCheapest: (cheapest: boolean) => void;
}

export function ListScreen({ pubs, prices: { data, failed }, cheapest, onCheapest }: ListProps) {
  const sorted = cheapest && data ? cheapestFirst(pubs, data) : pubs;
  // An estimate is never called the cheapest, so this is missing when one comes first.
  const lowest = cheapest && sorted[0] ? data?.get(sorted[0].id)?.pence : undefined;

  return (
    <>
      <PubsHeader count={pubs.length} view="list" />
      <button
        type="button"
        className="filter"
        aria-pressed={cheapest}
        onClick={() => onCheapest(!cheapest)}
      >
        Cheapest first
      </button>
      <p className="quiet" role="status">
        {!data && failed ? 'Prices could not load. Trying again…' : ''}
        {cheapest && data?.size === 0
          ? 'These are all estimates. Open a pub to add a real price.'
          : ''}
      </p>
      <ul className="pubs">
        {sorted.map((pub) => (
          <li key={pub.id}>
            <PubRow
              pub={pub}
              prices={data}
              isCheapest={lowest !== undefined && data?.get(pub.id)?.pence === lowest}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
