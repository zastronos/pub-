import './amenities.css';
import type { Amenity } from '../data/amenities';

/** The first amenity of a pub, to go beside its area, and how many more there are. */
export function AmenityLine({ amenities }: { amenities: Amenity[] }) {
  const [first, ...rest] = amenities;
  if (!first) return null;
  return (
    <>
      {' | '}
      <span className={first.isSpecial ? 'special-text' : undefined}>{first.name}</span>
      {rest.length ? (
        <>
          {` +${rest.length}`}
          <span className="unseen"> more</span>
        </>
      ) : null}
    </>
  );
}
