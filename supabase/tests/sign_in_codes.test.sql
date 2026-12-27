begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(26);

-- Clears out what using the app on this computer has left. The rollback at the end puts it back.
delete from auth.users;

-- John is on a night he made, checked in and voting. The others are new phones.
insert into auth.users (id, is_anonymous)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, true from generate_series(1, 5) n;
insert into public.people (id, name) values ('00000000-0000-4000-8000-000000000001', 'John O’Neil');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select start_night();
select start_vote(array['bar-6', 'king-lud']);
select cast_vote('bar-6');
select check_in('bar-6');
select add_note('bar-6', 2, 'there');
select set_config('test.first', make_sign_in_code(), true);
select matches(
  current_setting('test.first'), '^johnoneil#[0-9]{4}-[A-HJKMNP-Z2-9]{6}$',
  'a code is a name, the day and six random characters'
);
select set_config('test.code', make_sign_in_code(), true);
select isnt(current_setting('test.code'), current_setting('test.first'), 'the next code is different');
select throws_ok(
  'select * from private.sign_in_codes', '42501', null, 'nobody can read the saved codes'
);

reset role;
select is(count(*), 1::bigint, 'one code each') from private.sign_in_codes;
select is_empty(
  $$select 1 from private.sign_in_codes c
    where c::text ilike '%' || right(current_setting('test.code'), 6) || '%'$$,
  'the secret part is not saved in a readable form'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select throws_ok('select make_sign_in_code()', '42501', null, 'only members can have a code');
select is(sign_in_with_code('john'), 'not_a_code', 'something that is not a code is turned away');
select is(sign_in_with_code(null), 'not_a_code', 'so is nothing');
select is(
  sign_in_with_code(current_setting('test.first')), 'wrong_code', 'a replaced code does not work'
);
select is_empty('select 1 from people', 'and shows nothing');
select is(
  sign_in_with_code(' ' || replace(lower(current_setting('test.code')), '-', ' ')), 'signed_in',
  'the code works, however it is typed'
);
select results_eq('select id, name from people',
  $$values ('00000000-0000-4000-8000-000000000002'::uuid, 'John O’Neil')$$,
  'the new phone has the account');
select results_eq('select maker_id from nights',
  $$values ('00000000-0000-4000-8000-000000000002'::uuid)$$, 'still made their night');
select results_eq('select person_id from night_members',
  $$values ('00000000-0000-4000-8000-000000000002'::uuid)$$, 'is still on it');
select results_eq('select person_id, pub_id from check_ins',
  $$values ('00000000-0000-4000-8000-000000000002'::uuid, 'bar-6')$$, 'is still checked in');
select results_eq('select person_id, pub_id from ballots',
  $$values ('00000000-0000-4000-8000-000000000002'::uuid, 'bar-6')$$, 'has still voted');
select results_eq('select person_id from note_authors',
  $$values ('00000000-0000-4000-8000-000000000002'::uuid)$$, 'and still wrote their note');
select is(
  sign_in_with_code(current_setting('test.code')), 'signed_in', 'trying twice does no harm'
);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select is_empty('select 1 from people', 'the old phone is signed out');
reset role;
select is_empty(
  $$select 1 from auth.users where id = '00000000-0000-4000-8000-000000000001'$$,
  'and its sign-in is gone'
);

-- Ten wrong guesses at one name and day, from more than one phone. One was made above.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003"}';
select sign_in_with_code(left(current_setting('test.code'), -6) || 'AAAAA' || n)
from generate_series(2, 6) n;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000004"}';
select sign_in_with_code(left(current_setting('test.code'), -6) || 'BBBBB' || n)
from generate_series(2, 5) n;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000005"}';
select is(
  sign_in_with_code(current_setting('test.code')), 'too_many_tries',
  'after ten wrong guesses even the right code waits, on any phone'
);

reset role;
update private.wrong_sign_ins set tried_at = now() - interval '61 minutes';
select private.tidy_sign_ins();
select is_empty('select 1 from private.wrong_sign_ins', 'wrong guesses are forgotten after an hour');
set local role authenticated;
select is(
  sign_in_with_code(current_setting('test.code')), 'signed_in', 'and then the code works again'
);

select delete_account();
reset role;
select is_empty('select 1 from private.sign_in_codes', 'deleting an account deletes its code');
set local role anon;
select throws_ok(
  $$select sign_in_with_code('john#2212-K7QM9X')$$, '42501', null,
  'someone with no session cannot guess'
);

reset role;
select is_empty(
  $$select conrelid::regclass, conname from pg_constraint
    where confrelid in ('public.people'::regclass, 'public.night_members'::regclass)
      and confupdtype <> 'c'$$,
  'every table that names a person says "on update cascade", or signing in would fail for them'
);

select * from finish();
rollback;
