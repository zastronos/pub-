import { byName, loadFriends, type Friend } from './friends';
import { supabase } from './supabase';
import { unwrap } from './unwrap';

export interface VoteOption {
  pubId: string;
  voters: Friend[];
}

export interface Vote {
  /** The pub that won, once the vote is closed. */
  winnerId: string | null;
  /** In the order they were added. */
  options: VoteOption[];
}

/** The vote on this person's night, or null when nobody has started one. */
export async function loadVote(): Promise<Vote | null> {
  const [vote, options, ballots, friends] = await Promise.all([
    supabase.from('votes').select('winner_id').maybeSingle().then(unwrap),
    supabase.from('vote_options').select('pub_id').order('added_at').then(unwrap),
    supabase.from('ballots').select('person_id, pub_id').then(unwrap),
    loadFriends(),
  ]);
  if (!vote) return null;
  const votersFor = (pubId: string) =>
    (ballots ?? [])
      .filter((ballot) => ballot.pub_id === pubId)
      .flatMap((ballot) => friends.get(ballot.person_id) ?? [])
      .sort(byName);
  return {
    winnerId: vote.winner_id,
    options: (options ?? []).map(({ pub_id }) => ({ pubId: pub_id, voters: votersFor(pub_id) })),
  };
}

// Each of these is false when it came too late, such as voting just after the vote closed.

export async function startVote(pubIds: string[]): Promise<boolean> {
  return unwrap(await supabase.rpc('start_vote', { pub_ids: pubIds })) as boolean;
}

export async function suggestPub(pubId: string): Promise<boolean> {
  return unwrap(await supabase.rpc('suggest_pub', { pub_id: pubId })) as boolean;
}

/** Votes for a pub in place of any other, or for none when given null. */
export async function castVote(pubId: string | null): Promise<boolean> {
  return unwrap(await supabase.rpc('cast_vote', { pub_id: pubId })) as boolean;
}

export async function closeVote(winnerId: string): Promise<boolean> {
  return unwrap(await supabase.rpc('close_vote', { winner_id: winnerId })) as boolean;
}

export async function clearVote(): Promise<boolean> {
  return unwrap(await supabase.rpc('clear_vote')) as boolean;
}
