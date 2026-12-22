-- At most 20 nights at once, so that nobody can fill the database with them.

-- Leaves out one night, which is about to be replaced. Nights that nobody is on do not count, because
-- they would use up the limit for nothing.
create function private.nights_are_full(replacing uuid default null) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  -- One at a time, so that two people cannot both take the last one. Reading is not held up.
  lock table public.nights in share row exclusive mode;
  return (
    select count(*) from public.nights n
    where n.ends_at > now()
      and n.id is distinct from nights_are_full.replacing
      and exists (select 1 from public.night_members m where m.night_id = n.id)
  ) >= 20;
end;
$$;
revoke all on function private.nights_are_full(uuid) from public, anon, authenticated;

-- As before, but null when there are too many nights. Nothing has changed then.
create or replace function public.start_night() returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  me constant uuid := auth.uid();
  code text;
  night uuid;
  replacing uuid;
begin
  if not private.is_member() then
    raise insufficient_privilege using message = 'not a member';
  end if;

  -- Someone replacing the link of the night they are on wants the old link to stop working. A night
  -- they made but have since left carries on for the people still there.
  select n.id into replacing
  from public.nights n where n.maker_id = me and n.id = private.my_night();
  if private.nights_are_full(replacing) then
    return null;
  end if;

  delete from public.nights n
  where n.maker_id = me and (
    n.id = replacing
    or not exists (select 1 from public.night_members m where m.night_id = n.id)
  );
  loop
    code := private.new_code();
    insert into public.nights (code, maker_id, ends_at)
    values (code, me, private.next_6am(now()))
    on conflict do nothing
    returning id into night;
    exit when night is not null;
  end loop;

  insert into public.night_members as m (person_id, night_id) values (me, night)
  on conflict (person_id) do update set night_id = excluded.night_id, joined_at = now();
  return code;
end;
$$;

-- As before, but it checks for room first, so that nobody gets an account with no night.
create or replace function public.start_first_night(name text) returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  me constant uuid := auth.uid();
  my_name constant text := btrim(start_first_night.name);
begin
  if me is null then
    raise insufficient_privilege using message = 'not signed in';
  end if;
  if my_name is null or char_length(my_name) not between 1 and 30 then
    return 'name_needed';
  end if;
  if private.nights_are_full(private.my_night()) then
    return 'too_many_nights';
  end if;

  if not private.is_member() then
    -- One at a time, so that a rush of people cannot slip past the limit together.
    lock table private.first_nights in exclusive mode;
    delete from private.first_nights where started_at <= now() - interval '1 day';
    if (select count(*) from private.first_nights) >= 30 then
      return 'too_many_starts';
    end if;
    insert into private.first_nights default values;
    insert into public.people (id, name) values (me, my_name);
  end if;

  if public.start_night() is null then
    return 'too_many_nights';
  end if;
  return 'started';
end;
$$;
