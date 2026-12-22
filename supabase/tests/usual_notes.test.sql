begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(6);

insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-000000000001', true), ('00000000-0000-4000-8000-000000000002', true);
insert into public.people (id, name) values ('00000000-0000-4000-8000-000000000001', 'Ann');

delete from public.busy_notes;
insert into public.busy_notes (pub_id, level, source, noted_at) values
  -- Friday nights: one wild one with three notes, then two quiet ones. Each date counts once.
  ('bar-6', 3, 'there', '2026-11-06 21:00+00'),
  ('bar-6', 3, 'there', '2026-11-06 22:00+00'),
  ('bar-6', 3, 'there', '2026-11-06 23:00+00'),
  ('bar-6', 1, 'there', '2026-11-13 21:00+00'),
  ('bar-6', 1, 'there', '2026-11-20 20:00+00'),
  -- Half past midnight on a Saturday is late on Friday.
  ('melody', 2, 'there', '2026-11-07 00:30+00'),
  ('melody', 2, 'there', '2026-11-14 00:30+00'),
  ('melody', 2, 'there', '2026-11-14 00:40+00'),
  ('melody', 2, 'there', '2026-11-21 00:30+00'),
  ('melody', 2, 'there', '2026-11-21 00:40+00'),
  -- In summer, 7pm UTC is 8pm in Wishaw.
  ('robins', 0, 'there', '2026-07-01 19:00+00'),
  ('robins', 0, 'there', '2026-07-01 19:10+00'),
  ('robins', 0, 'there', '2026-07-08 19:00+00'),
  ('robins', 0, 'there', '2026-07-08 19:10+00'),
  ('robins', 0, 'there', '2026-07-15 19:00+00'),
  -- Five notes, but from only two dates.
  ('rosss', 3, 'there', '2026-11-06 21:00+00'),
  ('rosss', 3, 'there', '2026-11-06 21:10+00'),
  ('rosss', 3, 'there', '2026-11-13 21:00+00'),
  ('rosss', 3, 'there', '2026-11-13 21:10+00'),
  ('rosss', 3, 'there', '2026-11-13 21:20+00'),
  -- Three dates, but only four notes.
  ('imperial', 3, 'there', '2026-11-06 21:00+00'),
  ('imperial', 3, 'there', '2026-11-13 21:00+00'),
  ('imperial', 3, 'there', '2026-11-20 21:00+00'),
  ('imperial', 3, 'there', '2026-11-20 21:10+00'),
  -- Before the pubs open.
  ('king-lud', 3, 'there', '2026-11-06 09:00+00'),
  ('king-lud', 3, 'there', '2026-11-13 09:00+00'),
  ('king-lud', 3, 'there', '2026-11-20 09:00+00'),
  ('king-lud', 3, 'there', '2026-11-20 09:10+00'),
  ('king-lud', 3, 'there', '2026-11-27 09:00+00');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select results_eq(
  $$select day, band, level from usual_notes where pub_id = 'bar-6'$$,
  $$values (5, 'night', 2)$$, 'each date counts once'
);
select results_eq(
  $$select day, band, level from usual_notes where pub_id = 'melody'$$,
  $$values (5, 'late', 2)$$, 'after midnight belongs to the night before'
);
select results_eq(
  $$select day, band, level from usual_notes where pub_id = 'robins'$$,
  $$values (3, 'night', 0)$$, 'the time is the one in Wishaw, in summer too'
);
select is(
  (select count(*) from usual_notes), 3::bigint,
  'too few notes, too few dates, or a closed pub gives no average'
);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select is_empty('select * from usual_notes', 'someone who is not a member sees none');
set local role anon;
select throws_ok(
  'select * from usual_notes', '42501', null, 'nor does someone with no session'
);

select * from finish();
rollback;
