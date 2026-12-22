import './prices.css';
import type { Price } from '../data/prices';
import { ESTIMATE } from './constants';
import { money, priceAge } from './prices';

/** The price at the end of a row in the pub list. */
export function PriceTag({ price }: { price: Price | undefined }) {
  const source = price && (price.count > 1 ? `average of ${price.count}` : priceAge(price.notedAt));
  return (
    <span className={price ? 'price-tag' : 'price-tag quiet'}>
      <strong>{price ? money(price.pence) : `about ${money(ESTIMATE)}`}</strong>
      <span className="quiet">{source ?? 'estimate'}</span>
    </span>
  );
}
