import { useSyncExternalStore } from 'react';
import { STORAGE_KEY } from './constants';

// Favourites stay on the phone, so nobody else can see them and they work with no connection.
// They are kept as pub IDs with spaces between, because IDs never have a space in them.

const listeners = new Set<() => void>();

const read = () => localStorage.getItem(STORAGE_KEY) ?? '';

function write(saved: string) {
  if (saved) localStorage.setItem(STORAGE_KEY, saved);
  else localStorage.removeItem(STORAGE_KEY);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const idsIn = (saved: string) => new Set(saved.split(' ').filter(Boolean));

/** The IDs of this person's favourite pubs. */
export const useFavourites = (): ReadonlySet<string> =>
  idsIn(useSyncExternalStore(subscribe, read));

export function toggleFavourite(pubId: string) {
  const ids = idsIn(read());
  if (!ids.delete(pubId)) ids.add(pubId);
  write([...ids].join(' '));
}

export const forgetFavourites = () => write('');
