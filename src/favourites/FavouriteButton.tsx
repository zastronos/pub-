import './favourites.css';
import { Star } from './Star';
import { toggleFavourite, useFavourites } from './useFavourites';

export function FavouriteButton({ pubId }: { pubId: string }) {
  const isFavourite = useFavourites().has(pubId);
  return (
    <button
      type="button"
      className="on-ground choice favourite"
      aria-pressed={isFavourite}
      onClick={() => toggleFavourite(pubId)}
    >
      <Star filled={isFavourite} />
      Favourite
    </button>
  );
}
