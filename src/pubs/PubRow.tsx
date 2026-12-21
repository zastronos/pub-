import type { Prices } from '../data/prices';
import type { Pub } from '../data/pubs';
import { links } from '../app/route';
import { PriceTag } from '../prices/PriceTag';

interface Props {
  pub: Pub;
  /** Undefined until they have loaded. */
  prices: Prices | undefined;
  /** Stands out, as the best price on the list. */
  isCheapest?: boolean;
}

export function PubRow({ pub, prices, isCheapest = false }: Props) {
  return (
    <a className={isCheapest ? 'card pub-row cheapest' : 'card pub-row'} href={links.pub(pub.id)}>
      <span className="pub-name">
        {isCheapest ? <span className="best">Cheapest pint</span> : null}
        <strong>{pub.name}</strong>
        <span className="quiet">{pub.area}</span>
      </span>
      {prices ? <PriceTag price={prices.get(pub.id)} /> : null}
    </a>
  );
}
