begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(14);

-- Clears out what using the app on this computer has left. The rollback at the end puts it back.
delete from public.prices;

insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-000000000001', true),
  ('00000000-0000-4000-8000-000000000002', true);
insert into public.people (id, name) values ('00000000-0000-4000-8000-000000000001', 'Ann');
insert into public.prices (id, pub_id, pence, noted_at) values
  ('00000000-0000-4000-8000-0000000000aa', 'bar-6', 410, now() - interval '3 days'),
  ('00000000-0000-4000-8000-0000000000bb', 'bar-6', 420, now() - interval '11 minutes');

set local role anon;
select throws_ok('select * from latest_prices', '42501', null, 'without signing in, prices cannot be read');
select throws_ok($$select add_price('bar-6', 400)$$, '42501', null, 'or added');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select is_empty('select * from latest_prices', 'someone who has not joined sees no prices');
select throws_ok(
  $$select add_price('bar-6', 400)$$, '42501', 'not a member', 'and cannot add one'
);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select results_eq(
  'select pub_id, pence from latest_prices', $$values ('bar-6', 420)$$,
  'a member sees only the newest price for a pub'
);
select throws_ok(
  $$insert into prices (pub_id, pence) values ('bar-6', 1)$$, '42501', null,
  'prices cannot be written directly'
);
select throws_ok('select id from prices', '42501', null, 'the ID that allows an undo is private');
select throws_ok($$select add_price('bar-6', 39)$$, '23514', null, 'a missed decimal point is refused');
select throws_ok($$select add_price('nowhere', 400)$$, '23503', null, 'so is a pub that does not exist');

select set_config('test.mine', add_price('bar-6', 390)::text, true);
select is(
  (select pence from latest_prices where pub_id = 'bar-6'), 390, 'a new price takes over'
);
select ok(undo_price(current_setting('test.mine')::uuid), 'a slip can be undone');
select is(
  (select pence from latest_prices where pub_id = 'bar-6'), 420, 'which brings back the last one'
);
select ok(
  not undo_price('00000000-0000-4000-8000-0000000000bb'), 'after ten minutes it is too late'
);
select is(
  (select pence from latest_prices where pub_id = 'bar-6'), 420, 'and the price stays'
);

select * from finish();
rollback;
