import './prices.css';
import type { Price, Prices } from '../data/prices';
import type { ServerData } from '../data/useServerData';
import { PriceForm } from './PriceForm';
import { ESTIMATE } from './constants';
import { money, priceAge } from './prices';

interface Props {
  pubId: string;
  prices: ServerData<Prices>;
}

/** What a pint costs in one pub, with a way to put it right. */
export function PriceCard({ pubId, prices: { data, failed, refresh } }: Props) {
  const price = data?.get(pubId);
  return (
    <section className="card" aria-labelledby="price-title">
      <h2 id="price-title">Pint of house lager</h2>
      {data ? (
        <>
          <LatestPrice price={price} />
          <PriceForm pubId={pubId} latest={price?.pence} onChange={refresh} />
        </>
      ) : (
        <p role="status">{failed ? 'The price could not load. Trying again…' : 'Loading…'}</p>
      )}
    </section>
  );
}

function LatestPrice({ price }: { price: Price | undefined }) {
  return (
    <p>
      <strong className="big-price">
        {price ? money(price.pence) : `About ${money(ESTIMATE)}`}
      </strong>
      <span className="quiet">
        {price
          ? `Last added: ${priceAge(price.notedAt)}`
          : 'An estimate, until someone adds a real price.'}
      </span>
    </p>
  );
}
