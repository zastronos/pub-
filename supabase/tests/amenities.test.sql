begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(17);

-- Clears out what using the app on this computer has left. The rollback at the end puts it back.
delete from public.amenities where pub_id = 'king-lud';

insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-000000000001', true),
  ('00000000-0000-4000-8000-000000000002', true);
insert into public.people (id, name) values ('00000000-0000-4000-8000-000000000001', 'Ann');

set local role anon;
select throws_ok('select * from amenities', '42501', null, 'without signing in, none can be read');
select throws_ok($$select add_amenity('king-lud', 'Darts', false)$$, '42501', null, 'or added');
select throws_ok($$select remove_amenity('bar-6', 'Food')$$, '42501', null, 'or removed');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select is_empty('select * from amenities', 'someone who has not joined sees none');
select throws_ok(
  $$select add_amenity('king-lud', 'Darts', false)$$, '42501', 'not a member', 'and cannot add one'
);
select ok(not remove_amenity('bar-6', 'Food'), 'or remove one');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select isnt_empty($$select * from amenities where pub_id = 'bar-6'$$, 'a member sees them');
select throws_ok(
  $$insert into amenities (pub_id, name) values ('king-lud', 'Darts')$$, '42501', null,
  'they cannot be written directly'
);
select ok(add_amenity('king-lud', 'Darts', false), 'a member can add one');
select ok(add_amenity('king-lud', 'Free jukebox', true), 'and a special one');
select ok(not add_amenity('king-lud', 'DARTS', true), 'but not the same one twice');
select results_eq(
  $$select name, is_special from amenities where pub_id = 'king-lud' order by added_at$$,
  $$values ('Darts', false), ('Free jukebox', true)$$, 'both are saved as they were first written'
);
select throws_ok($$select add_amenity('king-lud', ' Pool ', false)$$, '23514', null, 'stray spaces are refused');
select throws_ok(
  $$select add_amenity('king-lud', repeat('a', 25), false)$$, '23514', null, 'so is a long name'
);
select ok(remove_amenity('king-lud', 'darts'), 'any member can remove one');
select ok(not remove_amenity('king-lud', 'darts'), 'which only works once');
select is(
  (
    select array_agg(add_amenity('king-lud', 'Thing ' || n, false) order by n)
    from generate_series(1, 20) n
  ),
  array_fill(true, array[19]) || false, 'a pub has room for 20'
);

select * from finish();
rollback;
