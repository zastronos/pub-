import '../busyness/busyness.css';
import '../favourites/favourites.css';
import type { PubFacts } from '../data/usePubFacts';
import type { Pub } from '../data/pubs';
import { links } from '../app/route';
import { AmenityLine } from '../amenities/AmenityLine';
import { isFresh } from '../busyness/busyness';
import { busyLine, usualNow } from '../busyness/usual';
import { Glass } from '../busyness/Glass';
import { whoIsHere } from '../checkIns/whoIsHere';
import { Star } from '../favourites/Star';
import { useFavourites } from '../favourites/useFavourites';
import { PriceTag } from '../prices/PriceTag';

interface Props {
  pub: Pub;
  facts: PubFacts;
  /** Makes the row stand out, and says why. */
  badge?: string | undefined;
}

export function PubRow({ pub, facts, badge }: Props) {
  const isFavourite = useFavourites().has(pub.id);
  const prices = facts.prices.data;
  const note = facts.notes.data?.get(pub.id);
  const usual = note ? undefined : usualNow(pub.id, facts.averages.data);
  const busy = busyLine(note, usual);
  const here = whoIsHere(pub.id, facts.checkIns.data ?? []);
  return (
    <a className={badge ? 'card pub-row best' : 'card pub-row'} href={links.pub(pub.id)}>
      {note ? (
        <Glass level={note.level} look={isFresh(note) ? 'now' : 'old'} />
      ) : (
        <Glass level={usual?.level} look="usual" />
      )}
      <span className="pub-name">
        {badge ? <span className="badge">{badge}</span> : null}
        <strong>
          {pub.name}
          {isFavourite ? (
            <>
              <span className="unseen">, a favourite</span>
              <Star filled />
            </>
          ) : null}
        </strong>
        {busy ? <span className="quiet">{busy}</span> : null}
        <span className="quiet">
          {pub.area}
          <AmenityLine amenities={facts.amenities.data?.get(pub.id) ?? []} />
        </span>
        {here ? <span className="here">{here}</span> : null}
      </span>
      {prices ? <PriceTag price={prices.get(pub.id)} /> : null}
    </a>
  );
}
