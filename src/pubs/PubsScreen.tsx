import './pubs.css';
import { lazy, Suspense } from 'react';
import type { Pub } from '../data/pubs';
import type { PubFacts } from '../data/usePubFacts';
import { FILTERS, VIEWS, type View } from './constants';
import { busiestFirst, cheapestFirst, type Arranged, type Order } from './order';
import { useFavourites } from '../favourites/useFavourites';
import { PubRow } from './PubRow';
import { links } from '../app/route';
import { Header } from '../ui/Header';

// The map code is bigger than the rest of the app put together, so it waits until it is wanted.
const PubMap = lazy(() => import('./PubMap'));

function PubsHeader({ count, view }: { count: number; view: View }) {
  return (
    <>
      <Header title="Pubs">{`${count} in and around Wishaw`}</Header>
      <nav className="switch" aria-label="View">
        {VIEWS.map((option) => (
          <a
            key={option.view}
            href={links[option.view]}
            aria-current={option.view === view ? 'page' : undefined}
          >
            {option.label}
          </a>
        ))}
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

interface ListProps {
  view: Exclude<View, 'map'>;
  pubs: Pub[];
  facts: PubFacts;
  order: Order;
  onOrder: (order: Order) => void;
}

export function ListScreen({ view, pubs, facts, order, onOrder }: ListProps) {
  const favourites = useFavourites();
  const shown = view === 'favourites' ? pubs.filter(({ id }) => favourites.has(id)) : pubs;
  const arranged = arrange(shown, facts, order);
  const badge = FILTERS.find((filter) => filter.order === order)?.badge;

  return (
    <>
      <PubsHeader count={pubs.length} view={view} />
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
      {shown.length === 0 && view === 'favourites' ? (
        <p className="card">No favourites yet. Open a pub and tap Favourite to add it here.</p>
      ) : null}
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

function arrange(pubs: Pub[], { prices, notes, averages }: PubFacts, order: Order): Arranged {
  if (order === 'cheapest' && prices.data) return cheapestFirst(pubs, prices.data);
  if (order === 'busiest' && notes.data) return busiestFirst(pubs, notes.data, averages.data);
  return { pubs, best: [] };
}

function hint(facts: PubFacts, order: Order): string {
  const { prices, notes } = facts;
  if (Object.values(facts).some(({ data, failed }) => !data && failed))
    return 'Some details could not load. Trying again…';
  if (order === 'cheapest' && prices.data?.size === 0)
    return 'These are all estimates. Open a pub to add a real price.';
  if (order === 'busiest' && notes.data?.size === 0)
    return 'No notes in the last 3 hours, so this is only a guess. Open a pub to say how busy it is.';
  return '';
}
