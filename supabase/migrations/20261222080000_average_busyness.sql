-- How busy each pub is, averaged over what people have said in the last three hours.
--
-- Each person counts once, by their latest note. A note counts for half as much with every hour that
-- passes, because a pub can fill up or empty quickly.

-- This has to see who wrote each note, which most people may not. So it gives back only the level and
-- how many people it is from. Once a name has been forgotten, a note counts as somebody new.
create function private.busy_averages() returns table (pub_id text, level int, people int)
language sql stable security definer set search_path = ''
begin atomic
  with newest as (
    select distinct on (n.pub_id, coalesce(a.person_id, n.id))
      n.pub_id,
      n.level,
      power(0.5, extract(epoch from now() - n.noted_at) / 3600) as weight
    from public.busy_notes n
    left join public.note_authors a on a.note_id = n.id
    where n.noted_at > now() - interval '3 hours'
    order by n.pub_id, coalesce(a.person_id, n.id), n.noted_at desc
  )
  select newest.pub_id, round(sum(newest.level * weight) / sum(weight))::int, count(*)::int
  from newest
  group by newest.pub_id;
end;
revoke all on function private.busy_averages() from public, anon, authenticated;
-- For the view below. The API does not expose the `private` schema, so nobody can call this directly.
grant execute on function private.busy_averages() to authenticated;

-- The rest comes from the newest note, with its author only for those who may see it.
create view public.busy_now with (security_invoker = true) as
select
  l.pub_id,
  b.level,
  b.people,
  l.level as latest_level,
  l.source,
  l.noted_at,
  l.author_id
from public.latest_notes l
join private.busy_averages() b on b.pub_id = l.pub_id;
revoke all on public.busy_now from anon, authenticated;
grant select on public.busy_now to authenticated;
