-- What each pub has, such as a pool table. Friends keep this right between them.
--
-- A special amenity is something that makes one pub worth the trip, and is shown in its own colour.
-- Nobody's name is stored with one.

create table public.amenities (
  pub_id text not null references public.pubs (id) on delete cascade,
  -- Short enough for a row in the list, with no stray spaces.
  name text not null check (
    char_length(name) between 1 and 24 and name !~ '[[:cntrl:]]' and name !~ '^ |  | $'
  ),
  is_special boolean not null default false,
  added_at timestamptz not null default clock_timestamp()
);
-- "Darts" and "darts" are the same thing.
create unique index amenities_pub_id_name_key on public.amenities (pub_id, lower(name));

alter table public.amenities enable row level security;
revoke all on public.amenities from anon, authenticated;
grant select on public.amenities to authenticated;

create policy "members see every amenity" on public.amenities
  for select to authenticated
  using ((select private.is_member()));

-- False when the pub has it already, or has 20 amenities, which is more than anyone would read.
create function public.add_amenity(pub_id text, name text, is_special boolean) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not private.is_member() then
    raise insufficient_privilege using message = 'not a member';
  end if;
  if (select count(*) from public.amenities a where a.pub_id = add_amenity.pub_id) >= 20 then
    return false;
  end if;
  insert into public.amenities (pub_id, name, is_special)
  values (add_amenity.pub_id, add_amenity.name, add_amenity.is_special)
  on conflict do nothing;
  return found;
end;
$$;

-- False when it was gone already.
create function public.remove_amenity(pub_id text, name text) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  delete from public.amenities a
  where a.pub_id = remove_amenity.pub_id
    and lower(a.name) = lower(remove_amenity.name)
    and private.is_member();
  return found;
end;
$$;

revoke all on function
  public.add_amenity(text, text, boolean), public.remove_amenity(text, text)
from public, anon, authenticated;
grant execute on function
  public.add_amenity(text, text, boolean), public.remove_amenity(text, text)
to authenticated;

-- A start, from CAMRA's pub pages (camra.org.uk) and the Commercial Hotel's listing on
-- whatsonglasgow.co.uk, read in December 2026. Some of those pages were last checked in 2021.
-- Nothing was listed for King Lud or Robin's Bar.
insert into public.amenities (pub_id, name, is_special) values
  ('bar-6', 'Food', false),
  ('bar-6', 'Live music', false),
  ('commercial-hotel', 'Food', false),
  ('corrigans', 'Karaoke', true),
  ('girdwoods', 'Live music', false),
  ('girdwoods', 'Sport on TV', false),
  ('imperial', 'Historic snugs', true),
  ('melody', 'Karaoke', true),
  ('rosss', 'Live music', false),
  ('wishaw-malt', 'Food', false),
  ('wishaw-malt', 'Beer garden', false),
  ('auld-hoose', 'Karaoke', true),
  ('auld-hoose', 'Live music', false),
  ('auld-hoose', 'Sport on TV', false),
  ('horse-and-anchor', 'Snooker', true),
  ('horse-and-anchor', 'Darts', false),
  ('horse-and-anchor', 'Live music', false),
  ('horse-and-anchor', 'Sport on TV', false),
  ('cherry-tree', 'Quiz Mondays', true),
  ('cherry-tree', 'Food', false),
  ('cherry-tree', 'Beer garden', false),
  ('cherry-tree', 'Sport on TV', false),
  ('clydesdale', 'Saturday karaoke', true),
  ('clydesdale', 'Pool table', false),
  ('clydesdale', 'Darts', false),
  ('clydesdale', 'Sport on TV', false),
  ('ravens-cliff', 'Food', false),
  ('ravens-cliff', 'Beer garden', false);
