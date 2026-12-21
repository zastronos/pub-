begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(47);

-- Set up -----------------------------------------------------------------------------------------

create schema tests;
create function tests.id(who text) returns uuid language sql immutable
return ('00000000-0000-4000-8000-00000000000' || position(who in 'abcdef'))::uuid;

-- Acts as one of the test people, the way the API does for a signed-in phone.
create function tests.act_as(who text) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', tests.id(who), 'role', 'authenticated')::text,
    true
  );
end;
$$;
grant usage on schema tests to authenticated;

insert into auth.users (id, is_anonymous, created_at)
select tests.id(who), true, now() from unnest(array['a', 'b', 'c', 'd', 'e', 'f']) who;

-- The first person gets in through a link made by hand.
insert into public.nights (code, ends_at) values ('start2', now() + interval '1 day');

-- The 6am cut-off --------------------------------------------------------------------------------

select is(private.next_6am('2026-01-10 21:00+00'), '2026-01-11 06:00+00', 'an evening ends the next morning');
select is(private.next_6am('2026-01-11 02:00+00'), '2026-01-11 06:00+00', 'after midnight still ends the same morning');
select is(private.next_6am('2026-01-11 06:00+00'), '2026-01-12 06:00+00', 'at 6am exactly, a new day starts');
select is(private.next_6am('2026-07-10 20:00+00'), '2026-07-11 05:00+00', 'summer uses British Summer Time');
select is(private.next_6am('2026-10-24 20:00+00'), '2026-10-25 06:00+00', 'the night the clocks go back ends at 6am');
select is(private.next_6am('2026-03-28 21:00+00'), '2026-03-29 05:00+00', 'the night the clocks go forward ends at 6am');

-- Codes ------------------------------------------------------------------------------------------

select ok(
  (select bool_and(private.new_code() ~ '^[a-hjkmnp-z2-9]{6}$') from generate_series(1, 500)),
  'codes are six easy-to-read characters'
);
select is(
  (select count(distinct private.new_code()) from generate_series(1, 500)), 500::bigint,
  'codes do not repeat'
);

-- Strangers --------------------------------------------------------------------------------------

set local role anon;
select throws_ok('select * from people', '42501', null, 'without signing in, people cannot be read');
select throws_ok('select * from nights', '42501', null, 'without signing in, nights cannot be read');
select throws_ok('select * from night_members', '42501', null, 'without signing in, members cannot be read');
select throws_ok($$select join_night('start2', 'Mallory')$$, '42501', null, 'without signing in, nobody can join');
reset role;

select tests.act_as('f');
select is_empty('select * from nights', 'a stranger who signed in sees no nights');
select throws_ok('select start_night()', '42501', 'not a member', 'a stranger cannot start a night');
select throws_ok('select private.new_code()', '42501', null, 'private helpers cannot be called');
select throws_ok('select private.tidy_up()', '42501', null, 'tidying up cannot be called');

-- Joining ----------------------------------------------------------------------------------------

select tests.act_as('a');
select is(join_night('wrnng2', 'Ann'), 'wrong_code', 'a wrong code is refused');
select is_empty('select id from people', 'a wrong code does not make a member');
select is(join_night('start2'), 'name_needed', 'a new person has to give a name');
select is(join_night('start2', '   '), 'name_needed', 'a blank name is refused');
select is(join_night('start2', repeat('x', 31)), 'name_needed', 'a very long name is refused');
select is(join_night(' START2 ', ' Ann '), 'joined', 'the right code works in capitals and with spaces');
select results_eq('select name from people', array['Ann'], 'the name is saved without the spaces');

select tests.act_as('b');
select is(join_night('start2', 'Bob'), 'joined', 'a second person joins');
select results_eq(
  'select name from people order by name', array['Ann', 'Bob'],
  'people on the same night see each other'
);

-- Two nights at once -----------------------------------------------------------------------------

select ok(start_night() ~ '^[a-hjkmnp-z2-9]{6}$', 'a member can start a night');
select results_eq('select name from people', array['Bob'], 'someone who moved on no longer sees the old night');
select results_eq(
  'select ends_at from nights', array[date_trunc('hour', (select ends_at from nights))],
  'a new night ends on the hour'
);

-- The test needs to pass Bob's code around, as a friend would.
reset role;
create temporary table bobs_night as
select code, id from public.nights where maker_id = tests.id('b');
grant select on bobs_night to authenticated;

select tests.act_as('a');
select results_eq('select name from people', array['Ann'], 'and the old night no longer sees them');
select results_eq('select code from nights', array['start2'], 'only my own night can be read');

select tests.act_as('c');
select is(join_night((select code from bobs_night), 'Cat'), 'joined', 'a third person joins the second night');
select tests.act_as('a');
select is(join_night((select code from bobs_night)), 'joined', 'a member joins another night without a name');
select is((select count(*) from people), 3::bigint, 'and sees everyone on it');
select is((select count(*) from nights), 1::bigint, 'and is only on one night');

-- Direct writes ----------------------------------------------------------------------------------

select throws_ok($$update people set name = 'x'$$, '42501', null, 'names cannot be written directly');
select throws_ok('delete from nights', '42501', null, 'nights cannot be deleted directly');
select throws_ok(
  $$insert into night_members (person_id, night_id) select id, (select id from nights) from people$$,
  '42501', null, 'nobody can be added to a night directly'
);
select throws_ok('select last_used_at from people', '42501', null, 'when friends last opened the app is private');

-- Renaming, new links, leaving -------------------------------------------------------------------

select rename_me(' Annie ');
select set_eq('select name from people', array['Annie', 'Bob', 'Cat'], 'renaming changes only my name');
select leave_night();
select is_empty('select * from nights', 'after leaving, the night is hidden');

select tests.act_as('b');
select start_night();
select tests.act_as('c');
select is_empty('select * from nights', 'a new link ends the old night for everyone on it');

-- Guessing codes ---------------------------------------------------------------------------------

select tests.act_as('d');
select join_night('wrnng2') from generate_series(1, 10);
select is(join_night('start2', 'Dan'), 'too_many_tries', 'ten wrong codes in an hour locks out even a right one');

-- Endings ----------------------------------------------------------------------------------------

select tests.act_as('c');
select join_night('start2');
reset role;
update public.nights set ends_at = now() where code = 'start2';
select tests.act_as('c');
select is_empty('select * from night_members', 'a night is hidden the moment it ends');
select is(join_night('start2'), 'wrong_code', 'and its code stops working');

reset role;
update auth.users set created_at = now() - interval '2 days' where id in (tests.id('a'), tests.id('e'));
update public.people set last_used_at = now() - interval '13 months' where id = tests.id('c');
select private.tidy_up();
select is_empty($$select * from public.nights where code = 'start2'$$, 'tidying up deletes a finished night');
select set_eq(
  $$select id from auth.users where id::text like '00000000-0000-4000-8000-%'$$,
  array[tests.id('a'), tests.id('b'), tests.id('d'), tests.id('f')],
  'tidying up deletes unused accounts and sign-ins that never joined, and nobody else'
);

select tests.act_as('b');
select delete_account();
reset role;
select is_empty(
  format($$
    select id from auth.users where id = %1$L
    union all select id from public.people where id = %1$L
    union all select person_id from public.night_members where person_id = %1$L
  $$, tests.id('b')),
  'deleting an account leaves nothing behind'
);

select * from finish();
rollback;
