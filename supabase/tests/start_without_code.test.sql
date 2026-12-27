begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(14);

-- Clears out what using the app on this computer has left. The rollback at the end puts it back.
delete from private.first_nights;

insert into auth.users (id, is_anonymous)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, true from generate_series(1, 3) n;

set local role anon;
select throws_ok(
  $$select start_first_night('Ann')$$, '42501', null, 'without signing in, nobody can start a night'
);

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select throws_ok('select * from private.first_nights', '42501', null, 'the count is private');
select is(start_first_night('  '), 'name_needed', 'a blank name is refused');
select is(start_first_night(null), 'name_needed', 'so is no name');
select is(start_first_night(repeat('x', 31)), 'name_needed', 'and a very long one');
select is_empty('select id from people', 'none of which makes a member');

select is(start_first_night(' Ann '), 'started', 'a new person can start a night with only a name');
select results_eq('select name from people', array['Ann'], 'which makes their account');
select is((select count(*) from nights where maker_id = auth.uid()), 1::bigint, 'and their night');

select is(start_first_night('Ann'), 'started', 'a second tap does no harm');

-- Leaving and starting again, over and over.
select leave_night(), start_night() from generate_series(1, 5);
reset role;
select is(
  (select count(*) from nights where maker_id = '00000000-0000-4000-8000-000000000001'), 1::bigint,
  'nights that nobody is on do not pile up'
);
select is((select count(*) from private.first_nights), 1::bigint, 'only new people are counted');

insert into private.first_nights select now() - interval '1 hour' from generate_series(1, 29);
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select is(start_first_night('Bob'), 'too_many_starts', 'there is a limit for each day');

reset role;
update private.first_nights set started_at = now() - interval '1 day';
set local role authenticated;
select is(start_first_night('Bob'), 'started', 'which lifts a day later');

select * from finish();
rollback;
