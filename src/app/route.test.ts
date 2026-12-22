import { expect, it } from 'vitest';
import { links, readRoute } from './route';

it.each([
  ['', { screen: 'pubs' }],
  ['#/nowhere', { screen: 'pubs' }],
  ['#/pub/', { screen: 'pubs' }],
  [links.pubs, { screen: 'pubs' }],
  [links.favourites, { screen: 'favourites' }],
  [links.map, { screen: 'map' }],
  [links.pub('bar-6'), { screen: 'pub', id: 'bar-6' }],
  [links.night, { screen: 'night', code: null }],
  ['#start2', { screen: 'night', code: 'start2' }],
])('reads %s', (hash, route) => {
  expect(readRoute(hash)).toEqual(route);
});
