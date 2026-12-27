import { AuthRetryableFetchError } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteAccount,
  joinNight,
  leaveNight,
  loadMembership,
  makeSignInCode,
  markUsed,
  rename,
  signInWithCode,
  startFirstNight,
  startNight,
} from './membership';

const server = vi.hoisted(() => ({
  auth: {
    getSession: vi.fn(),
    getUser: vi.fn(),
    signOut: vi.fn(),
    signInAnonymously: vi.fn(),
  },
  rpc: vi.fn(),
  tables: {} as Record<string, unknown>,
}));

vi.mock('./supabase', () => ({
  supabase: {
    auth: server.auth,
    rpc: server.rpc,
    from: (table: string) => {
      const answer = Promise.resolve({ data: server.tables[table], error: null });
      const query = Object.assign(answer, { maybeSingle: () => answer, order: () => answer });
      return { select: () => query };
    },
  },
}));

const ok = (data: unknown = null) => ({ data, error: null });
const failed = (error: Error) => ({ data: null, error });

beforeEach(() => {
  server.auth.getSession.mockResolvedValue(ok({ session: { user: { id: 'ann' } } }));
  server.auth.getUser.mockResolvedValue(ok());
  server.auth.signOut.mockResolvedValue(ok());
  server.auth.signInAnonymously.mockResolvedValue(ok());
  server.rpc.mockReset().mockResolvedValue(ok());
  server.tables = { people: [], nights: null, night_members: [] };
});

describe('loadMembership', () => {
  it('is null when nobody has signed in', async () => {
    server.auth.getSession.mockResolvedValue(ok({ session: null }));
    expect(await loadMembership()).toBeNull();
  });

  it('is null when signed in but not a member', async () => {
    expect(await loadMembership()).toBeNull();
  });

  it('has no night when the member is not on one', async () => {
    server.tables.people = [{ id: 'ann', name: 'Ann' }];
    expect(await loadMembership()).toEqual({ me: { id: 'ann', name: 'Ann' }, night: null });
  });

  it('lists the people on the night in the order they joined', async () => {
    server.tables = {
      people: [
        { id: 'ann', name: 'Ann' },
        { id: 'bob', name: 'Bob' },
      ],
      nights: { code: 'start2', maker_id: 'bob', ends_at: '2026-12-22T06:00:00+00:00' },
      // Someone who joined between the requests has no name yet, and is left for the next refresh.
      night_members: [{ person_id: 'bob' }, { person_id: 'new' }, { person_id: 'ann' }],
    };
    const membership = await loadMembership();
    expect(membership?.night).toEqual({
      code: 'start2',
      endsAt: new Date('2026-12-22T06:00:00Z'),
      isMine: false,
      isMyCall: false,
      people: [
        { id: 'bob', name: 'Bob' },
        { id: 'ann', name: 'Ann' },
      ],
    });
  });

  it('lets anyone close a vote once whoever made the link has left', async () => {
    server.tables = {
      people: [{ id: 'ann', name: 'Ann' }],
      nights: { code: 'start2', maker_id: 'bob', ends_at: '2026-12-22T06:00:00+00:00' },
      night_members: [{ person_id: 'ann' }],
    };
    expect((await loadMembership())?.night).toMatchObject({ isMine: false, isMyCall: true });
  });

  it('throws when the server cannot be reached', async () => {
    server.auth.getSession.mockResolvedValue(failed(new Error('offline')));
    await expect(loadMembership()).rejects.toThrow('offline');
  });
});

describe('joinNight', () => {
  it('uses the sign-in already on the phone', async () => {
    server.rpc.mockResolvedValue(ok('joined'));
    expect(await joinNight('start2')).toBe('joined');
    expect(server.auth.signInAnonymously).not.toHaveBeenCalled();
  });

  it('signs in afresh when there is no account, or it was deleted', async () => {
    server.auth.getUser.mockResolvedValue(failed(new Error('user not found')));
    server.rpc.mockResolvedValue(ok('joined'));
    await joinNight('start2', 'Ann');
    expect(server.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(server.auth.signInAnonymously).toHaveBeenCalledOnce();
    expect(server.rpc).toHaveBeenCalledWith('join_night', { code: 'start2', name: 'Ann' });
  });

  it('keeps the sign-in when the connection drops', async () => {
    server.auth.getUser.mockResolvedValue(failed(new AuthRetryableFetchError('offline', 0)));
    await expect(joinNight('start2', 'Ann')).rejects.toThrow('offline');
    expect(server.auth.signOut).not.toHaveBeenCalled();
  });
});

describe('startFirstNight', () => {
  it('makes an account with only a name', async () => {
    server.auth.getUser.mockResolvedValue(failed(new Error('user not found')));
    server.rpc.mockResolvedValue(ok('started'));
    expect(await startFirstNight('Ann')).toBe('started');
    expect(server.auth.signInAnonymously).toHaveBeenCalledOnce();
    expect(server.rpc).toHaveBeenCalledWith('start_first_night', { name: 'Ann' });
  });
});

describe('startNight', () => {
  it('says whether there was room for another night', async () => {
    server.rpc.mockResolvedValueOnce(ok('start2')).mockResolvedValueOnce(ok(null));
    expect(await startNight()).toBe('started');
    expect(await startNight()).toBe('too_many_nights');
  });
});

describe('changes', () => {
  it.each([
    ['leave_night', leaveNight, []],
    ['mark_used', markUsed, []],
    ['rename_me', () => rename('Annie'), [{ name: 'Annie' }]],
    ['delete_account', deleteAccount, []],
  ] as const)('%s calls the database, and throws when it fails', async (name, change, args) => {
    await change();
    expect(server.rpc).toHaveBeenCalledWith(name, ...args);

    server.rpc.mockResolvedValue(failed(new Error('refused')));
    await expect(change()).rejects.toThrow('refused');
  });

  it('forgets the sign-in once the account is deleted', async () => {
    await deleteAccount();
    expect(server.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('sign-in codes', () => {
  it('are made by the server', async () => {
    server.rpc.mockResolvedValue(ok('ann#2212-K7QM9X'));
    expect(await makeSignInCode()).toBe('ann#2212-K7QM9X');
    expect(server.rpc).toHaveBeenCalledWith('make_sign_in_code');
  });

  it('sign in a phone that nobody has used', async () => {
    server.auth.getUser.mockResolvedValue(failed(new Error('no session')));
    server.rpc.mockResolvedValue(ok('signed_in'));
    expect(await signInWithCode('ann#2212-K7QM9X')).toBe('signed_in');
    expect(server.auth.signInAnonymously).toHaveBeenCalledOnce();
    expect(server.rpc).toHaveBeenCalledWith('sign_in_with_code', { code: 'ann#2212-K7QM9X' });
  });
});
