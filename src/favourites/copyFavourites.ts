import { loadFavourites, saveFavourites } from '../data/favourites';
import { COPIED_KEY } from './constants';
import { idsIn, readFavourites, writeFavourites } from './useFavourites';

/**
 * Brings the phone and the account in step. The first time someone is on a phone, it gets what their
 * account has as well as its own. After that the phone is right, because an account is only ever
 * signed in on one.
 */
async function copyFavourites(personId: string) {
  const copied = localStorage.getItem(COPIED_KEY);
  if (!copied?.startsWith(`${personId} `)) {
    const fromAccount = await loadFavourites();
    writeFavourites([...new Set([...idsIn(readFavourites()), ...fromAccount])].join(' '));
  }
  const favourites = readFavourites();
  const copy = `${personId} ${favourites}`;
  if (copy === copied) return;
  await saveFavourites([...idsIn(favourites)]);
  localStorage.setItem(COPIED_KEY, copy);
}

let last = Promise.resolve();

/** One at a time, so that an older list never replaces a newer one. */
export function queueCopy(personId: string) {
  // Nothing is lost when this fails. The next change, or opening the app again, has another go.
  last = last.then(() => copyFavourites(personId)).catch(() => {});
  return last;
}
