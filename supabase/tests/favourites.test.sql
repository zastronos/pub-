begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(9);

insert into auth.users (id, is_anonymous)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, true from generate_series(1, 3) n;
insert into public.people (id, name) values
  ('00000000-0000-4000-8000-000000000001', 'Ann'),
  ('00000000-0000-4000-8000-000000000002', 'Bob');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select is(my_favourites(), '{}', 'nobody starts with a favourite');
select save_favourites(array['king-lud', 'bar-6', 'bar-6', 'not-a-pub', null]);
select is(my_favourites(), '{bar-6,king-lud}', 'each real pub is saved once');
select save_favourites(array['king-lud']);
select is(my_favourites(), '{king-lud}', 'saving again replaces the list');
select throws_ok(
  'select favourite_pubs from people', '42501', null, 'the list cannot be read from the table'
);
select set_config('test.code', make_sign_in_code(), true);

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select is(my_favourites(), '{}', 'a friend has their own');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003"}';
select is(my_favourites(), null, 'someone who is not a member has none');
select sign_in_with_code(current_setting('test.code'));
select is(my_favourites(), '{king-lud}', 'they come along to a new phone');

set local role anon;
select throws_ok('select my_favourites()', '42501', null, 'someone with no session cannot ask');
select throws_ok(
  $$select save_favourites('{}')$$, '42501', null, 'someone with no session cannot save'
);

select * from finish();
rollback;
