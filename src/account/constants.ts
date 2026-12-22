import type { SignInResult } from '../data/membership';

export const SIGN_IN_REFUSALS: Record<Exclude<SignInResult, 'signed_in'>, string> = {
  not_a_code: 'Sign-in codes look like john#2212-K7QM9X. Check yours and try again.',
  wrong_code:
    'That sign-in code does not work. Check it, or empty the box to start as someone new.',
  too_many_tries: 'Too many wrong codes. Try again in an hour.',
};
