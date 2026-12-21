import './prices.css';
import type { Price } from '../data/prices';
import { money, priceAge } from './prices';

/** The price at the end of a row in the pub list. */
export function PriceTag({ price }: { price: Price | undefined }) {
  if (!price) return <span className="price-tag quiet">No price</span>;
  return (
    <span className="price-tag">
      <strong>{money(price.pence)}</strong>
      <span className="quiet">{priceAge(price.notedAt)}</span>
    </span>
  );
}
