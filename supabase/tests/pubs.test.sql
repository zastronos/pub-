begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(5);

insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-000000000001', true),
  ('00000000-0000-4000-8000-000000000002', true);
insert into public.people (id, name) values ('00000000-0000-4000-8000-000000000001', 'Ann');

set local role anon;
select throws_ok('select * from pubs', '42501', null, 'without signing in, pubs cannot be read');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select is_empty('select * from pubs', 'someone who has not joined sees no pubs');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select is((select count(*) from pubs), 15::bigint, 'a member sees all fifteen');
select is_empty(
  -- Roughly eight miles by eight, so a typing mistake in a position stands out.
  $$select id from pubs
    where latitude not between 55.74 and 55.80 or longitude not between -3.98 and -3.86$$,
  'every pub is in or beside Wishaw'
);
select throws_ok($$update pubs set name = 'x'$$, '42501', null, 'pubs cannot be changed from the app');

select * from finish();
rollback;
