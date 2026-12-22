-- Lets someone new start a night without an invite code.
--
-- The app's address is public, so there is a limit on how many new people can get in this way. An
-- invite code still works for everyone else once it is reached.

-- One row for each new person who started a night in the last day. It does not say who they are.
create table private.first_nights (
  started_at timestamptz not null default now()
);
alter table private.first_nights enable row level security;

-- As before, but it also ends nights this person made that nobody is on, so that they cannot pile up.
create or replace function public.start_night() returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  me constant uuid := auth.uid();
  code text;
  night uuid;
begin
  if not private.is_member() then
    raise insufficient_privilege using message = 'not a member';
  end if;

  -- Someone replacing the link of the night they are on wants the old link to stop working. A night
  -- they made but have since left carries on for the people still there.
  delete from public.nights n
  where n.maker_id = me and (
    n.id = private.my_night()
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

-- Makes the account and the night in one step, so that a dropped connection cannot leave half of it.
create function public.start_first_night(name text) returns text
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

  perform public.start_night();
  return 'started';
end;
$$;

revoke all on function public.start_first_night(text) from public, anon, authenticated;
grant execute on function public.start_first_night(text) to authenticated;
