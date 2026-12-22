import type { Order } from './order';

export const FILTERS: { order: Order; label: string; badge: string }[] = [
  { order: 'cheapest', label: 'Cheapest first', badge: 'Cheapest pint' },
  { order: 'busiest', label: 'Busiest first', badge: 'Busiest right now' },
];

export const VIEWS = [
  { view: 'pubs', label: 'List' },
  { view: 'favourites', label: 'Favourites' },
  { view: 'map', label: 'Map' },
] as const;
export type View = (typeof VIEWS)[number]['view'];

export const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
export const MAP_FIT = { padding: 40 };
