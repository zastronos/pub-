begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(23);

-- Clears out what using the app on this computer has left. The rollback at the end puts it back.
delete from auth.users;
delete from private.push_keys;

insert into auth.users (id, is_anonymous)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, true from generate_series(1, 5) n;
insert into public.people (id, name) values
  ('00000000-0000-4000-8000-000000000001', 'Ann'),
  ('00000000-0000-4000-8000-000000000002', 'Bob'),
  ('00000000-0000-4000-8000-000000000003', 'Cat');
insert into public.nights (id, code, ends_at) values
  ('00000000-0000-4000-8000-0000000000a1', 'aaaaaa', now() + interval '7 days'),
  ('00000000-0000-4000-8000-0000000000b1', 'bbbbbb', now() + interval '7 days');
-- Ann and Bob are out together, and Cat is on another night.
insert into public.night_members (person_id, night_id) values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a1'),
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-0000000000a1'),
  ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-0000000000b1');

create function pg_temp.save(phone text) returns void language sql
as $$select public.save_phone('https://web.push.apple.com/' || phone, repeat('k', 87), repeat('a', 22))$$;

set local role anon;
select throws_ok('select pg_temp.save(''x'')', '42501', null, 'without signing in, no phone can be saved');
select throws_ok('select forget_phone()', '42501', null, 'or forgotten');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000005"}';
select throws_ok('select pg_temp.save(''x'')', '42501', null, 'someone who has not joined cannot save a phone');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select pg_temp.save('ann');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003"}';
select pg_temp.save('cat');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select pg_temp.save('old');
select pg_temp.save('bob');
select throws_ok('select * from private.phones', '42501', null, 'phones cannot be read');
select throws_ok(
  $$select save_phone('https://example.com/x', repeat('k', 87), repeat('a', 22))$$, '23514', null,
  'only a real delivery company can be sent to'
);
select throws_ok(
  $$select save_phone('https://example.com/.push.apple.com/', repeat('k', 87), repeat('a', 22))$$,
  '23514', null, 'even if the address mentions one'
);
select throws_ok($$select claim_arrival(auth.uid())$$, '42501', null, 'the app cannot ask who to tell');
select throws_ok('select read_push_keys()', '42501', null, 'or read the keys');
select throws_ok($$select save_push_keys('a', 'b')$$, '42501', null, 'or change them');
select throws_ok($$select drop_phone('a')$$, '42501', null, 'or drop a phone');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
set local role service_role;
select is_empty(
  $$select claim_arrival('00000000-0000-4000-8000-000000000001')$$, 'nobody is told before a check-in'
);
set local role authenticated;
select check_in('bar-6');
set local role service_role;
select results_eq(
  $$select person, pub, pub_id, endpoint from claim_arrival('00000000-0000-4000-8000-000000000001')$$,
  $$select 'Ann', name, id, 'https://web.push.apple.com/bob' from pubs where id = 'bar-6'$$,
  'Bob is told on the newest phone, and neither Ann nor Cat is'
);
set local role authenticated;
select check_out();
select check_in('bar-6');
set local role service_role;
select is_empty(
  $$select claim_arrival('00000000-0000-4000-8000-000000000001')$$, 'the same pub is told once a night'
);
set local role authenticated;
select check_in('king-lud');
set local role service_role;
select is(
  (select count(*) from claim_arrival('00000000-0000-4000-8000-000000000001')), 1::bigint,
  'moving on to another pub is told'
);

-- The phone changes hands.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003"}';
select pg_temp.save('bob');
set local role postgres;
select results_eq(
  $$select person_id from private.phones where endpoint like '%/bob'$$,
  $$values ('00000000-0000-4000-8000-000000000003'::uuid)$$, 'a phone belongs to its latest person'
);
set local role authenticated;
select forget_phone();
set local role postgres;
select is((select count(*) from private.phones), 1::bigint, 'turning notifications off forgets the phone');

-- Ann moves to a new phone.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select set_config('test.code', make_sign_in_code(), true);
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000004"}';
select is(sign_in_with_code(current_setting('test.code')), 'signed_in', 'Ann signs in on a new phone');
set local role postgres;
select is_empty('select * from private.phones', 'which stops notifications on the old one');
select is(
  (select count(*) from private.told_arrivals where person_id = '00000000-0000-4000-8000-000000000004'),
  2::bigint, 'and keeps what has been told'
);

set local role authenticated;
select pg_temp.save('ann');
set local role service_role;
select drop_phone('https://web.push.apple.com/ann');
set local role postgres;
select is_empty('select * from private.phones', 'a phone that is gone can be dropped');

set local role service_role;
select save_push_keys('first', 'one');
select save_push_keys('second', 'two');
select results_eq(
  'select * from read_push_keys()', $$values ('first', 'one')$$, 'the first keys are kept'
);
set local role postgres;
delete from public.nights;
select is_empty('select * from private.told_arrivals', 'what was told goes with the night');
select is((select count(*) from private.push_keys), 1::bigint, 'and the keys stay');

select * from finish();
rollback;
