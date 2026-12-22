import type { JoinResult, StartResult } from '../data/membership';

/** The same letters and length as the database gives out. */
export const CODE = /^[a-hjkmnp-z2-9]{6}$/;

export const REFUSALS: Record<
  Exclude<JoinResult, 'joined'> | Exclude<StartResult, 'started'>,
  string
> = {
  wrong_code: 'That code does not work. It may have ended, so ask for a new link.',
  too_many_tries: 'Too many wrong codes. Try again in an hour.',
  too_many_starts:
    'Too many new people have started a night today. Ask a friend for an invite code, or try again tomorrow.',
  name_needed: 'Enter your name first.',
};
