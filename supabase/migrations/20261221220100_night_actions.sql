-- What people can do on a night, and tidying up afterwards.

-- What each person can do ------------------------------------------------------------------------

create function public.join_night(code text, name text default null) returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  me constant uuid := auth.uid();
  wanted constant text := lower(btrim(join_night.code));
  my_name constant text := btrim(join_night.name);
  night uuid;
begin
  if me is null then
    raise insufficient_privilege using message = 'not signed in';
  end if;

  if (
    select count(*) from private.wrong_codes w
    where w.user_id = me and w.tried_at > now() - interval '1 hour'
  ) >= 10 then
    return 'too_many_tries';
  end if;

  select n.id into night from public.nights n where n.code = wanted and n.ends_at > now();
  if night is null then
    -- Returned rather than raised, because an error would undo this row and the limit with it.
    insert into private.wrong_codes (user_id) values (me);
    return 'wrong_code';
  end if;

  if my_name is null then
    if not private.is_member() then
      return 'name_needed';
    end if;
  elsif char_length(my_name) not between 1 and 30 then
    return 'name_needed';
  else
    insert into public.people as p (id, name) values (me, my_name)
    on conflict (id) do update set name = excluded.name, last_used_at = now();
  end if;

  insert into public.night_members as m (person_id, night_id) values (me, night)
  on conflict (person_id) do update set night_id = excluded.night_id, joined_at = now()
    where m.night_id <> excluded.night_id;
  return 'joined';
end;
$$;

create function public.start_night() returns text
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
  delete from public.nights n where n.maker_id = me and n.id = private.my_night();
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

create function public.leave_night() returns void
language sql volatile security definer set search_path = ''
begin atomic
  delete from public.night_members where person_id = (select auth.uid());
end;

create function public.rename_me(name text) returns void
language sql volatile security definer set search_path = ''
begin atomic
  update public.people set name = btrim(rename_me.name) where id = (select auth.uid());
end;

create function public.mark_used() returns void
language sql volatile security definer set search_path = ''
begin atomic
  update public.people set last_used_at = now()
  where id = (select auth.uid()) and last_used_at < now() - interval '1 day';
end;

create function public.delete_account() returns void
language sql volatile security definer set search_path = ''
begin atomic
  delete from auth.users where id = (select auth.uid());
end;

revoke all on function
  public.join_night(text, text), public.start_night(), public.leave_night(),
  public.rename_me(text), public.mark_used(), public.delete_account()
from public, anon, authenticated;
grant execute on function
  public.join_night(text, text), public.start_night(), public.leave_night(),
  public.rename_me(text), public.mark_used(), public.delete_account()
to authenticated;

-- Tidying up -------------------------------------------------------------------------------------

create function private.tidy_up() returns void
language sql volatile security definer set search_path = ''
begin atomic
  delete from public.nights where ends_at <= now();
  delete from private.wrong_codes where tried_at < now() - interval '1 hour';
  -- Sign-ins that never got as far as joining with a real code.
  delete from auth.users u
  where u.is_anonymous
    and u.created_at < now() - interval '1 day'
    and not exists (select 1 from public.people p where p.id = u.id);
  -- Members who have not opened the app for a year.
  delete from auth.users
  where id in (select id from public.people where last_used_at < now() - interval '12 months');
end;
revoke all on function private.tidy_up() from public, anon, authenticated;

create extension if not exists pg_cron;
-- Every five minutes. The policies already hide a night from the moment it ends.
select cron.schedule('tidy-up', '*/5 * * * *', 'select private.tidy_up()');
