-- "Where tonight?": friends on a night vote for a pub.
--
-- Only people on the night can see the vote. All of it is deleted at 6am, or with the night. The
-- options are saved when the vote starts, so a new price cannot swap a pub out half way through.

create table public.votes (
  night_id uuid primary key references public.nights (id) on delete cascade,
  -- Set when the vote is closed.
  winner_id text references public.pubs (id) on delete cascade,
  ends_at timestamptz not null default private.next_6am(now())
);
create table public.vote_options (
  night_id uuid not null references public.votes (night_id) on delete cascade,
  pub_id text not null references public.pubs (id) on delete cascade,
  added_at timestamptz not null default clock_timestamp(),
  primary key (night_id, pub_id)
);
create table public.ballots (
  -- The key is the person alone, so nobody can vote twice. Leaving the night takes this with it.
  person_id uuid primary key references public.night_members (person_id) on delete cascade,
  night_id uuid not null,
  pub_id text not null,
  foreign key (night_id, pub_id) references public.vote_options on delete cascade
);
create index ballots_night_id_pub_id_idx on public.ballots (night_id, pub_id);

-- What each person can read ----------------------------------------------------------------------

alter table public.votes enable row level security;
alter table public.vote_options enable row level security;
alter table public.ballots enable row level security;
revoke all on public.votes, public.vote_options, public.ballots from anon, authenticated;
grant select on public.votes, public.vote_options, public.ballots to authenticated;

create policy "the vote on my night" on public.votes
  for select to authenticated
  using (night_id = (select private.my_night()) and ends_at > now());

-- The inner queries only find a vote that the policy above allows.
create policy "options in my vote" on public.vote_options
  for select to authenticated using (night_id in (select v.night_id from public.votes v));
create policy "ballots in my vote" on public.ballots
  for select to authenticated using (night_id in (select v.night_id from public.votes v));

-- Helpers ----------------------------------------------------------------------------------------

-- The night this person is on, if it has a vote that is still open.
create function private.my_open_vote() returns uuid
language sql stable security definer set search_path = ''
return (
  select night_id from public.votes
  where night_id = private.my_night() and winner_id is null and ends_at > now()
);

-- Whoever made the link decides. If they are not on the night, anyone who is can.
create function private.is_my_call() returns boolean
language sql stable security definer set search_path = ''
return exists (
  select 1 from public.nights n
  where n.id = private.my_night() and (
    n.maker_id = auth.uid()
    or not exists (
      select 1 from public.night_members m
      where m.night_id = n.id and m.person_id = n.maker_id
    )
  )
);

create function private.forget_ballot() returns trigger
language plpgsql volatile security definer set search_path = ''
as $$
begin
  delete from public.ballots where person_id = new.person_id;
  return null;
end;
$$;
create trigger moving_night_ends_ballot
after update of night_id on public.night_members
for each row when (old.night_id <> new.night_id)
execute function private.forget_ballot();

create function private.tidy_votes() returns void
language sql volatile security definer set search_path = ''
begin atomic
  delete from public.votes where ends_at <= now();
end;

revoke all on function private.my_open_vote(), private.is_my_call(), private.forget_ballot(),
  private.tidy_votes()
from public, anon, authenticated;

-- Every five minutes. The policies above already hide a vote from the moment it ends.
select cron.schedule('tidy-votes', '*/5 * * * *', 'select private.tidy_votes()');
