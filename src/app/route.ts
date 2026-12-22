import { readCode } from '../night/invite';

/** What an address shows. An invite link is `#code`, and every other screen starts with `#/`. */
export type Route =
  | { screen: 'pubs' }
  | { screen: 'favourites' }
  | { screen: 'map' }
  | { screen: 'pub'; id: string }
  | { screen: 'night'; code: string | null };

export const links = {
  pubs: '#/pubs',
  favourites: '#/favourites',
  map: '#/map',
  night: '#/night',
  pub: (id: string) => `#/pub/${id}`,
};

export function readRoute(hash: string): Route {
  const code = readCode(hash);
  if (code) return { screen: 'night', code };
  const [, screen, id] = hash.split('/');
  if (screen === 'pub' && id) return { screen, id };
  if (screen === 'night') return { screen, code: null };
  if (screen === 'favourites' || screen === 'map') return { screen };
  return { screen: 'pubs' };
}
