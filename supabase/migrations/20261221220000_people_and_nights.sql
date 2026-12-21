-- People, nights out and invite links.
--
-- Nothing here can be written directly. Every change goes through a function in `public`, and row
-- level security decides what each person can read. Helpers live in `private`, which the API does
-- not expose.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

-- Tables -----------------------------------------------------------------------------------------

create table public.people (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 30),
  last_used_at timestamptz not null default now()
);
comment on table public.people is 'Friends who joined with an invite link. A row here is what makes someone a member.';

create table public.nights (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-hjkmnp-z2-9]{6}$'),
  maker_id uuid references public.people (id) on delete set null,
  ends_at timestamptz not null
);
comment on table public.nights is 'One night out and its invite code. Deleted at 6am.';

create table public.night_members (
  -- The key is the person alone, so nobody can be on two nights at once.
  person_id uuid primary key references public.people (id) on delete cascade,
  night_id uuid not null references public.nights (id) on delete cascade,
  joined_at timestamptz not null default now()
);
create index night_members_night_id_idx on public.night_members (night_id);

create index nights_maker_id_idx on public.nights (maker_id);

create table private.wrong_codes (
  user_id uuid not null references auth.users (id) on delete cascade,
  tried_at timestamptz not null default now()
);
create index wrong_codes_user_id_idx on private.wrong_codes (user_id, tried_at);

-- Helpers ----------------------------------------------------------------------------------------

create function private.next_6am(from_time timestamptz) returns timestamptz
language sql immutable set search_path = ''
return (
  date_trunc('day', (from_time at time zone 'Europe/London') - interval '6 hours')
  + interval '1 day 6 hours'
) at time zone 'Europe/London';

create function private.new_code() returns text
language plpgsql volatile set search_path = ''
as $$
declare
  -- No i, l, o, 0 or 1, because they are easy to mix up when typing.
  letters constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  code text := '';
  byte int;
begin
  while char_length(code) < 6 loop
    byte := get_byte(extensions.gen_random_bytes(1), 0);
    -- 248 is the largest multiple of 31 in a byte. Skipping the rest keeps every letter equally likely.
    if byte < 248 then
      code := code || substr(letters, byte % 31 + 1, 1);
    end if;
  end loop;
  return code;
end;
$$;

create function private.is_member() returns boolean
language sql stable security definer set search_path = ''
return exists (select 1 from public.people where id = (select auth.uid()));

create function private.my_night() returns uuid
language sql stable security definer set search_path = ''
return (
  select n.id
  from public.night_members m
  join public.nights n on n.id = m.night_id
  where m.person_id = (select auth.uid()) and n.ends_at > now()
);

revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_member(), private.my_night() to authenticated;

-- What each person can read ----------------------------------------------------------------------

alter table public.people enable row level security;
alter table public.nights enable row level security;
alter table public.night_members enable row level security;
alter table private.wrong_codes enable row level security;

revoke all on public.people, public.nights, public.night_members from anon, authenticated;
grant select (id, name) on public.people to authenticated;
grant select on public.nights, public.night_members to authenticated;

create policy "people on my night" on public.night_members
  for select to authenticated
  using (night_id = (select private.my_night()));

create policy "my night" on public.nights
  for select to authenticated
  using (id = (select private.my_night()));

-- The inner query only finds rows that the night_members policy above allows.
create policy "myself and people on my night" on public.people
  for select to authenticated
  using (
    id = (select auth.uid())
    or id in (select m.person_id from public.night_members m)
  );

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
