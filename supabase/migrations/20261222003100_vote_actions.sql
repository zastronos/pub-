-- What people can do in a vote. Each returns false when it came too late or was not theirs to do,
-- such as voting just after the vote closed.

create function public.start_vote(pub_ids text[]) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  night constant uuid := private.my_night();
begin
  if night is null or cardinality(pub_ids) not between 2 and 4 then
    return false;
  end if;
  delete from public.votes v where v.night_id = night and v.ends_at <= now();
  insert into public.votes (night_id) values (night) on conflict do nothing;
  -- Two people can tap at once. The second then joins the vote that the first one started.
  if found then
    insert into public.vote_options (night_id, pub_id)
    select night, wanted.pub_id
    from unnest(pub_ids) with ordinality as wanted (pub_id, position)
    order by wanted.position;
  end if;
  return true;
end;
$$;

create function public.suggest_pub(pub_id text) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  night constant uuid := private.my_open_vote();
begin
  if night is null
    or (select count(*) from public.vote_options o where o.night_id = night) >= 8 then
    return false;
  end if;
  insert into public.vote_options (night_id, pub_id) values (night, suggest_pub.pub_id)
  on conflict do nothing;
  return true;
end;
$$;

-- Votes for a pub, or takes the vote back when given null.
create function public.cast_vote(pub_id text) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  night constant uuid := private.my_open_vote();
begin
  if night is null then
    return false;
  end if;
  if cast_vote.pub_id is null then
    delete from public.ballots b where b.person_id = auth.uid();
  else
    insert into public.ballots as b (person_id, night_id, pub_id)
    values (auth.uid(), night, cast_vote.pub_id)
    on conflict (person_id) do update
    set night_id = excluded.night_id, pub_id = excluded.pub_id;
  end if;
  return true;
end;
$$;

-- The winner is named by whoever closes the vote, which is how a tie is broken. It has to be one of
-- the pubs with the most votes.
create function public.close_vote(winner_id text) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  night constant uuid := private.my_open_vote();
begin
  if night is null or not private.is_my_call() then
    return false;
  end if;
  update public.votes v set winner_id = close_vote.winner_id
  where v.night_id = night and close_vote.winner_id in (
    select b.pub_id from public.ballots b
    where b.night_id = night
    group by b.pub_id
    order by count(*) desc
    fetch first 1 row with ties
  );
  return found;
end;
$$;

-- Clears the vote so that a new one can start.
create function public.clear_vote() returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not private.is_my_call() then
    return false;
  end if;
  delete from public.votes v where v.night_id = private.my_night();
  return found;
end;
$$;

revoke all on function
  public.start_vote(text[]), public.suggest_pub(text), public.cast_vote(text),
  public.close_vote(text), public.clear_vote()
from public, anon, authenticated;
grant execute on function
  public.start_vote(text[]), public.suggest_pub(text), public.cast_vote(text),
  public.close_vote(text), public.clear_vote()
to authenticated;
