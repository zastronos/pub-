begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(9);

-- Twenty nights with someone on each, five that nobody is on, and one that has ended.
insert into auth.users (id, is_anonymous)
select ('00000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid, true
from generate_series(1, 23) n;
insert into public.people (id, name)
select id, 'Friend' from auth.users
where id::text between '00000000-0000-4000-8000-000000000001' and '00000000-0000-4000-8000-000000000022';
delete from public.nights;
insert into public.nights (code, maker_id, ends_at)
select private.new_code(), id, now() + interval '1 hour' from public.people
where id::text <= '00000000-0000-4000-8000-000000000019';
insert into public.night_members (person_id, night_id) select maker_id, id from public.nights;
insert into public.nights (code, ends_at)
select private.new_code(), now() + interval '1 hour' from generate_series(1, 5);
insert into public.nights (code, ends_at) values ('ended2', now());
insert into public.night_members (person_id, night_id)
select '00000000-0000-4000-8000-000000000022', id from public.nights where code = 'ended2';

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000020"}';
select isnt(start_night(), null, 'the twentieth night can start');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000021"}';
select is(start_night(), null, 'the next one cannot');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000023"}';
select is(start_first_night('Ann'), 'too_many_nights', 'not for someone new either');
select is_empty('select id from people', 'who does not get an account with no night');
select throws_ok(
  'select private.nights_are_full()', '42501', null, 'the count cannot be asked for directly'
);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select set_config('test.old', code, true) from nights;
select isnt(start_night(), null, 'someone can still replace the link of their own night');
select isnt_empty(
  $$select 1 from nights where code <> current_setting('test.old')$$, 'which gives them a new one'
);

select leave_night();
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000021"}';
select isnt(start_night(), null, 'once everyone leaves a night, there is room again');
select is(
  start_first_night('Friend'), 'started', 'and a second tap from someone on a night does no harm'
);

select * from finish();
rollback;
