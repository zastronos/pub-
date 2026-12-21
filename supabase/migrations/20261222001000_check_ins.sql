-- Who is at which pub right now.
--
-- Only friends on the same night can see a check-in. It goes when the person checks out, leaves the
-- night or joins another, and by itself after three hours or at 6am, whichever comes first.

create table public.check_ins (
  -- The key is the person alone, so nobody can be in two pubs. Leaving the night takes this with it.
  person_id uuid primary key references public.night_members (person_id) on delete cascade,
  night_id uuid not null references public.nights (id) on delete cascade,
  pub_id text not null references public.pubs (id) on delete cascade,
  ends_at timestamptz not null
);
create index check_ins_night_id_idx on public.check_ins (night_id);

alter table public.check_ins enable row level security;
revoke all on public.check_ins from anon, authenticated;
grant select (person_id, night_id, pub_id, ends_at) on public.check_ins to authenticated;

create policy "check-ins on my night" on public.check_ins
  for select to authenticated
  using (night_id = (select private.my_night()) and ends_at > now());

-- Joining another night updates the membership instead of replacing it, so the check-in has to be
-- ended here.
create function private.forget_check_in() returns trigger
language plpgsql volatile security definer set search_path = ''
as $$
begin
  delete from public.check_ins where person_id = new.person_id;
  return null;
end;
$$;
revoke all on function private.forget_check_in() from public, anon, authenticated;

create trigger moving_night_ends_check_in
after update of night_id on public.night_members
for each row when (old.night_id <> new.night_id)
execute function private.forget_check_in();

-- What each person can do ------------------------------------------------------------------------

-- False when they are not on a night, because then there is nobody to tell.
create function public.check_in(pub_id text) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  night constant uuid := private.my_night();
begin
  if night is null then
    return false;
  end if;
  insert into public.check_ins as c (person_id, night_id, pub_id, ends_at)
  values (
    auth.uid(), night, check_in.pub_id,
    least(now() + interval '3 hours', private.next_6am(now()))
  )
  on conflict (person_id) do update
  set night_id = excluded.night_id, pub_id = excluded.pub_id, ends_at = excluded.ends_at;
  return true;
end;
$$;

create function public.check_out() returns void
language sql volatile security definer set search_path = ''
begin atomic
  delete from public.check_ins where person_id = (select auth.uid());
end;

revoke all on function public.check_in(text), public.check_out() from public, anon, authenticated;
grant execute on function public.check_in(text), public.check_out() to authenticated;

-- Tidying up -------------------------------------------------------------------------------------

create function private.tidy_check_ins() returns void
language sql volatile security definer set search_path = ''
begin atomic
  delete from public.check_ins where ends_at <= now();
end;
revoke all on function private.tidy_check_ins() from public, anon, authenticated;

-- Every five minutes. The policy above already hides a check-in from the moment it ends.
select cron.schedule('tidy-check-ins', '*/5 * * * *', 'select private.tidy_check_ins()');
