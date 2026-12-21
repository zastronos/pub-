import type { CheckIn } from '../data/checkIns';

const list = new Intl.ListFormat('en-GB');

/** Such as "You and Bob are here", or null when nobody is. */
export function whoIsHere(pubId: string, checkIns: CheckIn[]): string | null {
  const here = checkIns.filter((checkIn) => checkIn.pubId === pubId);
  if (here.length === 0) return null;
  const me = here.filter(({ isMe }) => isMe).map(() => 'You');
  const friends = here.filter(({ isMe }) => !isMe).map(({ name }) => name);
  const isOneFriend = here.length === 1 && me.length === 0;
  return `${list.format([...me, ...friends])} ${isOneFriend ? 'is' : 'are'} here`;
}
