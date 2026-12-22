import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { unwrap } from './unwrap';

export interface Person {
  id: string;
  name: string;
}

export interface Night {
  code: string;
  endsAt: Date;
  isMine: boolean;
  /** Whoever made the link decides when a vote ends. Without them, anyone on the night can. */
  isMyCall: boolean;
  /** Everyone on the night, in the order they joined. */
  people: Person[];
}

export interface Membership {
  me: Person;
  night: Night | null;
}

export type JoinResult = 'joined' | 'wrong_code' | 'too_many_tries' | 'name_needed';
export type StartResult = 'started' | 'name_needed' | 'too_many_starts' | 'too_many_nights';

/** Who this phone belongs to and the night they are on, or null if nobody has joined on it yet. */
export async function loadMembership(): Promise<Membership | null> {
  const { session } = unwrap(await supabase.auth.getSession());
  if (!session) return null;

  // Row level security limits all three to this person and the night they are on.
  const [people, night, members] = await Promise.all([
    supabase.from('people').select('id, name').then(unwrap),
    supabase.from('nights').select('code, maker_id, ends_at').maybeSingle().then(unwrap),
    supabase.from('night_members').select('person_id').order('joined_at').then(unwrap),
  ]);

  const byId = new Map(people?.map((person) => [person.id, person]));
  const me = byId.get(session.user.id);
  if (!me) return null;

  return {
    me,
    night: night && {
      code: night.code,
      endsAt: new Date(night.ends_at),
      isMine: night.maker_id === me.id,
      isMyCall:
        night.maker_id === me.id || !members?.some(({ person_id }) => person_id === night.maker_id),
      people: (members ?? []).flatMap(({ person_id }) => byId.get(person_id) ?? []),
    },
  };
}

/** Joins a night. A name is needed the first time, and makes the account. */
export async function joinNight(code: string, name?: string): Promise<JoinResult> {
  await ensureSignedIn();
  return unwrap(await supabase.rpc('join_night', { code, name })) as JoinResult;
}

async function ensureSignedIn() {
  // Asks the server, because a sign-in saved on this phone may belong to an account that was deleted.
  const { error } = await supabase.auth.getUser();
  if (!error) return;
  if (isAuthRetryableFetchError(error)) throw error;
  await supabase.auth.signOut({ scope: 'local' });
  unwrap(await supabase.auth.signInAnonymously());
}

/** Starts a night with a new code. If this person made the night they are on, that one ends. */
export async function startNight(): Promise<StartResult> {
  return unwrap(await supabase.rpc('start_night')) ? 'started' : 'too_many_nights';
}

/** Starts a night for someone new, which makes their account too. They need no invite code. */
export async function startFirstNight(name: string): Promise<StartResult> {
  await ensureSignedIn();
  return unwrap(await supabase.rpc('start_first_night', { name })) as StartResult;
}

/** Makes a code that gets this person back into their account. It replaces any they had before. */
export async function makeSignInCode(): Promise<string> {
  return unwrap(await supabase.rpc('make_sign_in_code')) as string;
}

export type SignInResult = 'signed_in' | 'not_a_code' | 'wrong_code' | 'too_many_tries';

/** Moves the account with this code onto this phone, which signs it out on the old one. */
export async function signInWithCode(code: string): Promise<SignInResult> {
  await ensureSignedIn();
  return unwrap(await supabase.rpc('sign_in_with_code', { code })) as SignInResult;
}

export async function leaveNight() {
  unwrap(await supabase.rpc('leave_night'));
}

export async function rename(name: string) {
  unwrap(await supabase.rpc('rename_me', { name }));
}

/** Notes that the account is in use, so it is not tidied away after a year. */
export async function markUsed() {
  unwrap(await supabase.rpc('mark_used'));
}

export async function deleteAccount() {
  unwrap(await supabase.rpc('delete_account'));
  await supabase.auth.signOut({ scope: 'local' });
}
