import { useSyncExternalStore } from 'react';
import { STORAGE_KEY } from './constants';

// Favourites are kept on the phone, so they work with no connection. copyFavourites.ts copies them to
// the person's account, so they are not lost with the phone.
// They are kept as pub IDs with spaces between, because IDs never have a space in them.

const listeners = new Set<() => void>();

export const readFavourites = () => localStorage.getItem(STORAGE_KEY) ?? '';

export function writeFavourites(saved: string) {
  if (saved) localStorage.setItem(STORAGE_KEY, saved);
  else localStorage.removeItem(STORAGE_KEY);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const idsIn = (saved: string) => new Set(saved.split(' ').filter(Boolean));

/** The favourites as they are kept on the phone, which changes only when they do. */
export const useSavedFavourites = () => useSyncExternalStore(subscribe, readFavourites);

/** The IDs of this person's favourite pubs. */
export const useFavourites = (): ReadonlySet<string> => idsIn(useSavedFavourites());

export function toggleFavourite(pubId: string) {
  const ids = idsIn(readFavourites());
  if (!ids.delete(pubId)) ids.add(pubId);
  writeFavourites([...ids].join(' '));
}

export const forgetFavourites = () => writeFavourites('');
