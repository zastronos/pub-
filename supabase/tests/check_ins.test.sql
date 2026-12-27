begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(19);

-- Clears out what using the app on this computer has left. The rollback at the end puts it back.
delete from auth.users;

insert into auth.users (id, is_anonymous)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, true from generate_series(1, 5) n;
insert into public.people (id, name) values
  ('00000000-0000-4000-8000-000000000001', 'Ann'),
  ('00000000-0000-4000-8000-000000000002', 'Bob'),
  ('00000000-0000-4000-8000-000000000003', 'Cat'),
  ('00000000-0000-4000-8000-000000000004', 'Dan');
insert into public.nights (id, code, ends_at) values
  ('00000000-0000-4000-8000-0000000000a1', 'aaaaaa', now() + interval '7 days'),
  ('00000000-0000-4000-8000-0000000000b1', 'bbbbbb', now() + interval '7 days');
-- Ann and Bob are out together, Cat is on another night, and Dan is on none.
insert into public.night_members (person_id, night_id) values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a1'),
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-0000000000a1'),
  ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-0000000000b1');

set local role anon;
select throws_ok('select * from check_ins', '42501', null, 'without signing in, check-ins cannot be read');
select throws_ok($$select check_in('bar-6')$$, '42501', null, 'or made');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000005"}';
select ok(not check_in('bar-6'), 'someone who has not joined cannot check in');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000004"}';
select ok(not check_in('bar-6'), 'nor can a member who is not on a night');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select ok(check_in('bar-6'), 'Ann can check in');
select ok(check_in('king-lud'), 'and move on to another pub');
select results_eq('select pub_id from check_ins', $$values ('king-lud')$$, 'which leaves the first');
set local role postgres;
select ok(
  (select ends_at = least(now() + interval '3 hours', private.next_6am(now())) from public.check_ins),
  'it ends after three hours, or at 6am if that is sooner'
);
set local role authenticated;
select throws_ok(
  $$insert into check_ins values (auth.uid(), private.my_night(), 'bar-6', now())$$, '42501', null,
  'check-ins cannot be written directly'
);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select is((select count(*) from check_ins), 1::bigint, 'Bob, on the same night, sees where Ann is');
select check_out();
select is((select count(*) from check_ins), 1::bigint, 'but cannot check her out');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003"}';
select is_empty('select * from check_ins', 'Cat, on another night, sees nothing');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000004"}';
select is_empty('select * from check_ins', 'and neither does Dan, on none');

-- Ann joins Cat's night.
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select join_night('bbbbbb');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003"}';
select is_empty('select * from check_ins', 'joining another night does not bring the check-in along');
set local role postgres;
select is_empty('select * from public.check_ins', 'and leaves none behind');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select check_in('bar-6');
select check_out();
select is_empty('select * from check_ins', 'Ann can check out');
select check_in('bar-6');
select leave_night();
set local role postgres;
select is_empty('select * from public.check_ins', 'leaving the night checks her out too');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select check_in('bar-6');
set local role postgres;
update public.check_ins set ends_at = now();
set local role authenticated;
select is_empty('select * from check_ins', 'a check-in is hidden from the moment it ends');
set local role postgres;
select private.tidy_check_ins();
select is_empty('select * from public.check_ins', 'and then deleted');

select * from finish();
rollback;
