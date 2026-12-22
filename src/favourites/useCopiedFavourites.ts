import { useEffect } from 'react';
import { queueCopy } from './copyFavourites';
import { useSavedFavourites } from './useFavourites';

/** Keeps the copy of this person's favourites on their account up to date. */
export function useCopiedFavourites(personId: string) {
  const favourites = useSavedFavourites();

  useEffect(() => {
    const copy = () => {
      if (document.visibilityState === 'visible') void queueCopy(personId);
    };
    copy();
    document.addEventListener('visibilitychange', copy);
    return () => document.removeEventListener('visibilitychange', copy);
  }, [personId, favourites]);
}
