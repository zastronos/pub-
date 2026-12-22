begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(9);

insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-000000000001', true),
  ('00000000-0000-4000-8000-000000000002', true);
insert into public.people (id, name) values ('00000000-0000-4000-8000-000000000001', 'Ann');
delete from public.prices;
insert into public.prices (pub_id, pence, noted_at) values
  ('bar-6', 400, now() - interval '3 days'),
  ('bar-6', 425, now() - interval '2 days'),
  -- Older than 30 days, so it no longer counts.
  ('bar-6', 200, now() - interval '31 days'),
  -- Nothing recent, so only the newest counts.
  ('melody', 390, now() - interval '40 days'),
  ('melody', 300, now() - interval '50 days');
-- Six recent prices. The oldest is one too many.
insert into public.prices (pub_id, pence, noted_at)
select 'robins', case n when 6 then 1000 else 400 + n end, now() - make_interval(days => n)
from generate_series(1, 6) n;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select results_eq(
  $$select pence, price_count, latest_pence from average_prices where pub_id = 'bar-6'$$,
  $$values (413, 2, 425)$$, 'recent prices are averaged to the nearest penny'
);
select is(
  (select noted_at from average_prices where pub_id = 'bar-6'), now() - interval '2 days',
  'with the date of the latest'
);
select results_eq(
  $$select pence, price_count, latest_pence from average_prices where pub_id = 'melody'$$,
  $$values (390, 1, 390)$$, 'an old price stands alone when there is nothing newer'
);
select results_eq(
  $$select pence, price_count, latest_pence from average_prices where pub_id = 'robins'$$,
  $$values (403, 5, 401)$$, 'only the newest five count'
);
select is_empty(
  $$select 1 from average_prices where pub_id = 'king-lud'$$, 'a pub with no prices has no average'
);

select set_config('test.mine', add_price('bar-6', 525)::text, true);
select results_eq(
  $$select pence, price_count, latest_pence from average_prices where pub_id = 'bar-6'$$,
  $$values (450, 3, 525)$$, 'a new price joins the average'
);
select undo_price(current_setting('test.mine')::uuid);
select results_eq(
  $$select pence, price_count, latest_pence from average_prices where pub_id = 'bar-6'$$,
  $$values (413, 2, 425)$$, 'and leaves it when it is undone'
);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select is_empty('select * from average_prices', 'someone who has not joined sees none');
set local role anon;
select throws_ok(
  'select * from average_prices', '42501', null, 'nor does someone with no session'
);

select * from finish();
rollback;
