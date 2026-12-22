begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(31);

insert into auth.users (id, is_anonymous)
select ('00000000-0000-4000-8000-00000000000' || n)::uuid, true from generate_series(1, 4) n;
insert into public.people (id, name) values
  ('00000000-0000-4000-8000-000000000001', 'Ann'),
  ('00000000-0000-4000-8000-000000000002', 'Bob'),
  ('00000000-0000-4000-8000-000000000003', 'Cat'),
  ('00000000-0000-4000-8000-000000000004', 'Dan');
-- Ann made the first night and Bob is on it. Cat is on another, and Dan is on none.
insert into public.nights (id, code, maker_id, ends_at) values
  ('00000000-0000-4000-8000-0000000000a1', 'aaaaaa', '00000000-0000-4000-8000-000000000001', now() + interval '7 days'),
  ('00000000-0000-4000-8000-0000000000b1', 'bbbbbb', null, now() + interval '7 days');
insert into public.night_members (person_id, night_id) values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a1'),
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-0000000000a1'),
  ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-0000000000b1');

set local role anon;
select throws_ok('select * from votes', '42501', null, 'without signing in, a vote cannot be read');
select throws_ok($$select start_vote('{bar-6,melody}')$$, '42501', null, 'or started');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000004"}';
select ok(not start_vote('{bar-6,melody}'), 'someone who is not on a night cannot start one');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select ok(not cast_vote('bar-6'), 'there is no voting before it starts');
select ok(not start_vote('{bar-6}'), 'it needs at least two pubs');
select ok(start_vote('{melody,bar-6}'), 'anyone on the night can start it');
select ok(start_vote('{robins,rosss}'), 'starting it again is harmless');
select results_eq(
  'select pub_id from vote_options order by added_at', $$values ('melody'), ('bar-6')$$,
  'and keeps the first options, in order'
);
select ok(suggest_pub('king-lud'), 'anyone can add a pub');
select ok(cast_vote('bar-6'), 'Bob votes');
select ok(cast_vote('melody'), 'and can think again');
select throws_ok(
  $$select cast_vote('robins')$$, '23503', null, 'but not for a pub that is not an option'
);
select throws_ok(
  $$insert into ballots values (auth.uid(), private.my_night(), 'bar-6')$$, '42501', null,
  'ballots cannot be written directly'
);
select ok(not close_vote('melody'), 'Bob cannot close it, because Ann made the link');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select results_eq(
  'select person_id, pub_id from ballots',
  $$values ('00000000-0000-4000-8000-000000000002'::uuid, 'melody')$$, 'Ann sees one vote from Bob'
);
select cast_vote('king-lud');
select cast_vote(null);
select is((select count(*) from ballots), 1::bigint, 'a vote can be taken back');
select cast_vote('king-lud');
select ok(not close_vote('bar-6'), 'a pub without the most votes cannot win');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003"}';
select is_empty('select * from votes', 'Cat, on another night, cannot see the vote');
select is_empty('select * from vote_options', 'or its options');
select is_empty('select * from ballots', 'or who voted for what');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select ok(close_vote('king-lud'), 'Ann breaks the tie');
select is((select winner_id from votes), 'king-lud', 'and everyone can see the winner');
select ok(not cast_vote('melody'), 'nobody can vote after that');
select ok(not suggest_pub('robins'), 'or add a pub');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select ok(not clear_vote(), 'Bob cannot clear it');

-- Ann, who made the link, moves to Cat's night.
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001"}';
select join_night('bbbbbb');
set local role postgres;
select is_empty(
  $$select * from public.ballots where person_id = '00000000-0000-4000-8000-000000000001'$$,
  'moving to another night takes back the vote'
);
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002"}';
select ok(clear_vote(), 'with Ann gone, Bob can decide');
select is_empty('select * from ballots', 'and clearing the vote clears the ballots');

select start_vote('{bar-6,melody}');
select cast_vote('bar-6');
set local role postgres;
update public.votes set ends_at = now();
set local role authenticated;
select is_empty('select * from ballots', 'from 6am the vote is hidden');
select ok(not cast_vote('melody'), 'and closed');
set local role postgres;
select private.tidy_votes();
select is_empty('select * from public.ballots', 'and then deleted');

select * from finish();
rollback;
