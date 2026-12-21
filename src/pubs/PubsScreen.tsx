import './pubs.css';
import { lazy, Suspense } from 'react';
import type { Pub } from '../data/pubs';
import type { PubFacts } from '../data/usePubFacts';
import { busiestFirst, cheapestFirst, type Arranged, type Order } from './order';
import { PubRow } from './PubRow';
import { links } from '../app/route';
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

export function MapScreen({ pubs, facts }: { pubs: Pub[]; facts: PubFacts }) {
  return (
    <>
      <PubsHeader count={pubs.length} view="map" />
      <Suspense fallback={<p role="status">Loading the map…</p>}>
        <PubMap pubs={pubs} facts={facts} />
      </Suspense>
    </>
  );
}

const FILTERS: { order: Order; label: string; badge: string }[] = [
  { order: 'cheapest', label: 'Cheapest first', badge: 'Cheapest pint' },
  { order: 'busiest', label: 'Busiest first', badge: 'Busiest right now' },
];

interface ListProps {
  pubs: Pub[];
  facts: PubFacts;
  order: Order;
  onOrder: (order: Order) => void;
}

export function ListScreen({ pubs, facts, order, onOrder }: ListProps) {
  const arranged = arrange(pubs, facts, order);
  const badge = FILTERS.find((filter) => filter.order === order)?.badge;

  return (
    <>
      <PubsHeader count={pubs.length} view="list" />
      <div className="filters" role="group" aria-label="Order">
        {FILTERS.map((filter) => (
          <button
            key={filter.order}
            type="button"
            className="on-ground choice"
            aria-pressed={filter.order === order}
            onClick={() => onOrder(filter.order === order ? 'name' : filter.order)}
          >
            {filter.label}
          </button>
        ))}
      </div>
      <p className="quiet" role="status">
        {hint(facts, order)}
      </p>
      <ul className="pubs">
        {arranged.pubs.map((pub) => (
          <li key={pub.id}>
            <PubRow
              pub={pub}
              facts={facts}
              badge={arranged.best.includes(pub) ? badge : undefined}
            />
          </li>
        ))}
      </ul>
    </>
  );
}

function arrange(pubs: Pub[], { prices, notes }: PubFacts, order: Order): Arranged {
  if (order === 'cheapest' && prices.data) return cheapestFirst(pubs, prices.data);
  if (order === 'busiest' && notes.data) return busiestFirst(pubs, notes.data);
  return { pubs, best: [] };
}

function hint({ prices, notes }: PubFacts, order: Order): string {
  if ((!prices.data && prices.failed) || (!notes.data && notes.failed))
    return 'Some details could not load. Trying again…';
  if (order === 'cheapest' && prices.data?.size === 0)
    return 'These are all estimates. Open a pub to add a real price.';
  if (order === 'busiest' && notes.data?.size === 0)
    return 'No notes in the last 3 hours. Open a pub to say how busy it is.';
  return '';
}
