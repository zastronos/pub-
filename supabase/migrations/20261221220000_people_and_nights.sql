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
