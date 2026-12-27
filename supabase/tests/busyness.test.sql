begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(20);

-- Clears out what using the app on this computer has left. The rollback at the end puts it back.
delete from public.busy_notes;

insert into auth.users (id, is_anonymous)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, true from generate_series(1, 4) n;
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
insert into public.busy_notes (pub_id, level, source, noted_at) values
  ('king-lud', 3, 'heard', now() - interval '181 minutes'),
  ('melody', 1, 'heard', now() - interval '13 months');

set local role anon;
select throws_ok('select * from latest_notes', '42501', null, 'without signing in, notes cannot be read');
select throws_ok($$select add_note('bar-6', 1, 'there')$$, '42501', null, 'or added');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000004"}';
select is_empty('select * from busy_notes', 'someone who has not joined sees no notes');
select throws_ok(
  $$select add_note('bar-6', 1, 'there')$$, '42501', 'not a member', 'and cannot add one'
);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select is_empty('select * from latest_notes', 'a note is out of date after three hours');
select throws_ok($$select add_note('bar-6', 4, 'there')$$, '23514', null, 'there are only four levels');
select throws_ok($$select add_note('bar-6', 1, 'guess')$$, '23514', null, 'and three sources');
select throws_ok(
  $$insert into busy_notes (pub_id, level, source) values ('bar-6', 1, 'there')$$, '42501', null,
  'notes cannot be written directly'
);
select set_config('test.note', add_note('bar-6', 2, 'there')::text, true);
select results_eq(
  'select level::int, source, author_id from latest_notes',
  $$values (2, 'there', '00000000-0000-4000-8000-000000000001'::uuid)$$,
  'Ann sees her own note'
);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select is(
  (select author_id from latest_notes), '00000000-0000-4000-8000-000000000001'::uuid,
  'Bob, on the same night, sees who wrote it'
);
select ok(not undo_note(current_setting('test.note')::uuid), 'but cannot undo it for her');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003"}';
select is((select level::int from latest_notes), 2, 'Cat, on another night, sees the level');
select is((select author_id from latest_notes), null, 'but not who wrote it');
select is_empty('select * from note_authors', 'even by asking for the authors directly');

set local role postgres;
update public.night_members set night_id = '00000000-0000-4000-8000-0000000000b1'
where person_id = '00000000-0000-4000-8000-000000000001';
set local role authenticated;
select is(
  (select author_id from latest_notes), null, 'and still not once Ann moves over to that night'
);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select ok(undo_note(current_setting('test.note')::uuid), 'Ann can undo her note');
select is_empty('select * from latest_notes', 'which takes it away for everyone');

select set_config('test.note', add_note('bar-6', 3, 'phoned')::text, true);
set local role postgres;
update public.busy_notes set noted_at = now() - interval '11 minutes' where pub_id = 'bar-6';
update public.note_authors set forget_at = now();
set local role authenticated;
select ok(not undo_note(current_setting('test.note')::uuid), 'after ten minutes it is too late');
select is((select author_id from latest_notes), null, 'from 6am the name is hidden');

set local role postgres;
select private.tidy_notes();
select results_eq(
  'select (select count(*) from note_authors), (select count(*) from busy_notes)',
  'values (0::bigint, 2::bigint)',
  'tidying removes the names and year-old notes, and keeps the rest'
);

select * from finish();
rollback;
