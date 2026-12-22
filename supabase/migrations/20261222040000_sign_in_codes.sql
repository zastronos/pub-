-- Sign-in codes, such as john#2212-K7QM9X, so that people can get their account back on another phone.
--
-- A code works like a password. Only a hash of its last six characters is kept, so nobody can read a
-- code out of the database. It is shown once, and getting a new one replaces it.

create table private.sign_in_codes (
  person_id uuid primary key references public.people (id) on update cascade on delete cascade,
  -- The part before the dash: a name and the day the code was made. Two people can have the same one.
  handle text not null,
  secret_hash text not null
);
create index sign_in_codes_handle_idx on private.sign_in_codes (handle);

-- Nothing here refers to auth.users, because deleting an account would wipe its wrong tries.
create table private.wrong_sign_ins (
  handle text not null,
  user_id uuid not null,
  tried_at timestamptz not null default now()
);
create index wrong_sign_ins_tried_at_idx on private.wrong_sign_ins (tried_at);

alter table private.sign_in_codes enable row level security;
alter table private.wrong_sign_ins enable row level security;

-- Moving to another phone changes a person's ID, so everything that points at it has to follow. ----

alter table public.nights
  drop constraint nights_maker_id_fkey,
  add constraint nights_maker_id_fkey foreign key (maker_id)
    references public.people (id) on update cascade on delete set null;
alter table public.night_members
  drop constraint night_members_person_id_fkey,
  add constraint night_members_person_id_fkey foreign key (person_id)
    references public.people (id) on update cascade on delete cascade;
alter table public.note_authors
  drop constraint note_authors_person_id_fkey,
  add constraint note_authors_person_id_fkey foreign key (person_id)
    references public.people (id) on update cascade on delete cascade;
alter table public.check_ins
  drop constraint check_ins_person_id_fkey,
  add constraint check_ins_person_id_fkey foreign key (person_id)
    references public.night_members (person_id) on update cascade on delete cascade;
alter table public.ballots
  drop constraint ballots_person_id_fkey,
  add constraint ballots_person_id_fkey foreign key (person_id)
    references public.night_members (person_id) on update cascade on delete cascade;

-- What each person can do ------------------------------------------------------------------------

-- Makes this person's code. Any code they had before stops working.
create function public.make_sign_in_code() returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  secret constant text := private.new_code();
  my_handle text;
begin
  select coalesce(
    nullif(left(regexp_replace(lower(p.name), '[^[:alnum:]]', '', 'g'), 12), ''), 'friend'
  ) || to_char(now() at time zone 'Europe/London', '"#"DDMM')
  into my_handle
  from public.people p where p.id = auth.uid();
  if my_handle is null then
    raise insufficient_privilege using message = 'not a member';
  end if;

  insert into private.sign_in_codes as c (person_id, handle, secret_hash)
  values (auth.uid(), my_handle, extensions.crypt(secret, extensions.gen_salt('bf', 8)))
  on conflict (person_id) do update
  set handle = excluded.handle, secret_hash = excluded.secret_hash;
  return my_handle || '-' || upper(secret);
end;
$$;

-- Moves the account that a code belongs to onto this phone, which signs it out on the old one.
create function public.sign_in_with_code(code text) returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  me constant uuid := auth.uid();
  -- Forgives spaces, capitals and a missing dash.
  typed constant text := lower(regexp_replace(sign_in_with_code.code, '[[:space:]-]', '', 'g'));
  wanted constant text := left(typed, -6);
  person uuid;
begin
  if me is null then
    raise insufficient_privilege using message = 'not signed in';
  end if;
  if typed is null or typed !~ '^[[:alnum:]]{1,12}#[0-9]{4}[a-z0-9]{6}$' then
    return 'not_a_code';
  end if;
  -- A second try after the first one's answer was lost.
  if private.is_member() then
    return 'signed_in';
  end if;

  -- One at a time for each name and day, so that a rush of guesses cannot slip past the limit.
  perform pg_advisory_xact_lock(hashtextextended(wanted, 0));
  if (
    select count(*) from private.wrong_sign_ins w
    where w.tried_at > now() - interval '1 hour' and (w.handle = wanted or w.user_id = me)
  ) >= 10 then
    return 'too_many_tries';
  end if;

  select c.person_id into person
  from private.sign_in_codes c
  where c.handle = wanted and c.secret_hash = extensions.crypt(right(typed, 6), c.secret_hash);
  if person is null then
    -- Returned rather than raised, because an error would undo this row and the limit with it.
    insert into private.wrong_sign_ins (handle, user_id) values (wanted, me);
    return 'wrong_code';
  end if;

  update public.people set id = me, last_used_at = now() where id = person;
  delete from auth.users where id = person;
  return 'signed_in';
end;
$$;

revoke all on function public.make_sign_in_code(), public.sign_in_with_code(text)
from public, anon, authenticated;
grant execute on function public.make_sign_in_code(), public.sign_in_with_code(text)
to authenticated;

-- Tidying up -------------------------------------------------------------------------------------

create function private.tidy_sign_ins() returns void
language sql volatile security definer set search_path = ''
begin atomic
  delete from private.wrong_sign_ins where tried_at < now() - interval '1 hour';
end;
revoke all on function private.tidy_sign_ins() from public, anon, authenticated;

select cron.schedule('tidy-sign-ins', '*/5 * * * *', 'select private.tidy_sign_ins()');
