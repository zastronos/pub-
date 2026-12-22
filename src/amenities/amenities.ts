import type { Amenities, Amenity } from '../data/amenities';
import { USUAL } from './constants';

const isSame = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** What can be ticked for a pub: the usual ones, then any ordinary ones that friends have added. */
export function choicesFor(pubId: string, amenities: Amenities): string[] {
  const added = [...amenities.values()].flat().filter(({ isSpecial }) => !isSpecial);
  const specials = (amenities.get(pubId) ?? []).filter(({ isSpecial }) => isSpecial);
  return [...USUAL, ...added.map(({ name }) => name)].filter(
    (name, index, all) =>
      all.findIndex((other) => isSame(other, name)) === index &&
      !specials.some((special) => isSame(special.name, name)),
  );
}

/** Tidies a name that someone typed, and spells it the way it already is if it is a known one. */
export function tidyName(typed: string, known: string[]): string {
  const name = typed.trim().replace(/\s+/g, ' ');
  return known.find((other) => isSame(other, name)) ?? name;
}

export const has = (amenities: Amenity[], name: string) =>
  amenities.some((amenity) => isSame(amenity.name, name));
