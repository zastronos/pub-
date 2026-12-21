import type { Prices } from '../data/prices';
import type { Pub } from '../data/pubs';
import type { ServerData } from '../data/useServerData';
import { mapsLink } from './places';
import { links } from '../app/route';
import { PriceCard } from '../prices/PriceCard';
import { Header } from '../ui/Header';

interface Props {
  /** Missing when an old link names a pub that has since been taken off the list. */
  pub: Pub | undefined;
  prices: ServerData<Prices>;
}

export function PubScreen({ pub, prices }: Props) {
  return (
    <>
      <a className="back" href={links.pubs}>
        All pubs
      </a>
      {pub ? (
        <>
          <Header title={pub.name}>{pub.area}</Header>
          <PriceCard key={pub.id} pubId={pub.id} prices={prices} />
          <section className="card" aria-labelledby="where-title">
            <h2 id="where-title">Where it is</h2>
            <address>
              {pub.address}
              <br />
              {pub.postcode}
            </address>
            <a className="button primary" href={mapsLink(pub)} target="_blank" rel="noreferrer">
              Open in Maps
            </a>
            {pub.position_is_exact ? null : (
              <p className="quiet">
                Its pin on our map is close but not exact. Go by the address instead.
              </p>
            )}
          </section>
        </>
      ) : (
        <Header title="Pub not found">It may have been taken off the list.</Header>
      )}
    </>
  );
}
