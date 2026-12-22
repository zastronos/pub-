begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(12);

insert into auth.users (id, is_anonymous)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, true from generate_series(1, 4) n;
insert into public.people (id, name) values
  ('00000000-0000-4000-8000-000000000001', 'Ann'),
  ('00000000-0000-4000-8000-000000000002', 'Bob'),
  ('00000000-0000-4000-8000-000000000003', 'Cat');
delete from public.busy_notes;
insert into public.busy_notes (pub_id, level, source, noted_at) values
  -- Two rammed notes from two hours ago weigh a quarter each, so one dead note now outweighs them.
  ('melody', 3, 'there', now() - interval '2 hours'),
  ('melody', 3, 'there', now() - interval '2 hours'),
  ('melody', 0, 'phoned', now()),
  -- Too old to count at all.
  ('robins', 0, 'there', now() - interval '181 minutes'),
  ('robins', 2, 'heard', now() - interval '1 hour');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select results_eq(
  $$select level, people, latest_level::int, source from busy_now where pub_id = 'melody'$$,
  $$values (1, 3, 0, 'phoned')$$, 'newer notes count for more'
);
select results_eq(
  $$select level, people from busy_now where pub_id = 'robins'$$,
  $$values (2, 1)$$, 'notes from over three hours ago do not count'
);

select add_note('bar-6', 0, 'there');
select results_eq(
  $$select level, people from busy_now where pub_id = 'bar-6'$$, $$values (0, 1)$$,
  'one person is their own average'
);
-- Everything in this test happens at one moment, so make her first note a little older.
set local role postgres;
update public.busy_notes set noted_at = now() - interval '1 minute' where pub_id = 'bar-6';
set local role authenticated;
select set_config('test.note', add_note('bar-6', 3, 'there')::text, true);
select results_eq(
  $$select level, people from busy_now where pub_id = 'bar-6'$$, $$values (3, 1)$$,
  'someone who changes their mind counts once, by their latest note'
);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select set_config('test.bob', add_note('bar-6', 1, 'there')::text, true);
select results_eq(
  $$select level, people from busy_now where pub_id = 'bar-6'$$, $$values (2, 2)$$,
  'two people are averaged'
);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003"}';
select is(
  (select people from busy_now where pub_id = 'bar-6'), 2, 'a stranger sees how many people it is from'
);
select is(
  (select author_id from busy_now where pub_id = 'bar-6'), null, 'but not who any of them are'
);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select ok(undo_note(current_setting('test.bob')::uuid), 'Bob can undo his note');
select results_eq(
  $$select level, people from busy_now where pub_id = 'bar-6'$$, $$values (3, 1)$$,
  'which takes it out of the average'
);
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select undo_note(current_setting('test.note')::uuid);
select results_eq(
  $$select level, people from busy_now where pub_id = 'bar-6'$$, $$values (0, 1)$$,
  'undoing a change of mind brings back the note before it'
);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000004"}';
select is_empty('select * from busy_now', 'someone who has not joined sees none');
set local role anon;
select throws_ok('select * from busy_now', '42501', null, 'nor does someone with no session');

select * from finish();
rollback;
