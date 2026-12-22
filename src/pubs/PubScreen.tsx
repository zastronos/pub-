import type { Membership } from '../data/membership';
import type { Pub } from '../data/pubs';
import type { PubFacts } from '../data/usePubFacts';
import { mapsLink } from './places';
import { links } from '../app/route';
import { AmenitiesCard } from '../amenities/AmenitiesCard';
import { CheckInCard } from '../checkIns/CheckInCard';
import { BusyCard } from '../busyness/BusyCard';
import { FavouriteButton } from '../favourites/FavouriteButton';
import { PriceCard } from '../prices/PriceCard';
import { Header } from '../ui/Header';

interface Props {
  /** Missing when an old link names a pub that has since been taken off the list. */
  pub: Pub | undefined;
  facts: PubFacts;
  membership: Membership;
}

export function PubScreen({ pub, facts, membership }: Props) {
  return (
    <>
      <a className="back" href={links.pubs}>
        All pubs
      </a>
      {pub ? (
        <>
          <Header title={pub.name}>{pub.area}</Header>
          <FavouriteButton pubId={pub.id} />
          <PriceCard key={`price-${pub.id}`} pubId={pub.id} prices={facts.prices} />
          <BusyCard
            key={`busy-${pub.id}`}
            pubId={pub.id}
            notes={facts.notes}
            averages={facts.averages.data}
            membership={membership}
          />
          <AmenitiesCard key={`amenities-${pub.id}`} pubId={pub.id} amenities={facts.amenities} />
          <CheckInCard
            key={`here-${pub.id}`}
            pubId={pub.id}
            checkIns={facts.checkIns}
            isOnNight={!!membership.night}
          />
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
