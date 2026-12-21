-- How busy each pub is, as noted by hand.
--
-- The notes themselves name nobody and are kept for a year. Who wrote one is in a table of its own,
-- which only that person and the friends on their night can read, and which is emptied at 6am.

create table public.busy_notes (
  id uuid primary key default gen_random_uuid(),
  pub_id text not null references public.pubs (id) on delete cascade,
  -- 0 dead, 1 quiet, 2 busy, 3 rammed.
  level smallint not null check (level between 0 and 3),
  source text not null check (source in ('there', 'phoned', 'heard')),
  noted_at timestamptz not null default now()
);
create index busy_notes_pub_id_noted_at_idx on public.busy_notes (pub_id, noted_at desc);

create table public.note_authors (
  note_id uuid primary key references public.busy_notes (id) on delete cascade,
  person_id uuid not null references public.people (id) on delete cascade,
  -- The night they were on when they wrote it, so that joining another one does not show it to them.
  night_id uuid references public.nights (id) on delete set null,
  forget_at timestamptz not null default private.next_6am(now())
);
create index note_authors_person_id_idx on public.note_authors (person_id);
create index note_authors_night_id_idx on public.note_authors (night_id);

-- What each person can read ----------------------------------------------------------------------

alter table public.busy_notes enable row level security;
alter table public.note_authors enable row level security;
revoke all on public.busy_notes, public.note_authors from anon, authenticated;
grant select on public.busy_notes to authenticated;
grant select (note_id, person_id, night_id, forget_at) on public.note_authors to authenticated;

create policy "members see every note" on public.busy_notes
  for select to authenticated
  using ((select private.is_member()));

create policy "my notes and ones from my night" on public.note_authors
  for select to authenticated
  using (
    forget_at > now()
    and (person_id = (select auth.uid()) or night_id = (select private.my_night()))
  );

-- The newest note for each pub. After three hours it says nothing about now, so it is left out.
create view public.latest_notes with (security_invoker = true) as
select distinct on (n.pub_id) n.pub_id, n.level, n.source, n.noted_at, a.person_id as author_id
from public.busy_notes n
left join public.note_authors a on a.note_id = n.id
where n.noted_at > now() - interval '3 hours'
order by n.pub_id, n.noted_at desc;
revoke all on public.latest_notes from anon, authenticated;
grant select on public.latest_notes to authenticated;

-- What each person can do ------------------------------------------------------------------------

create function public.add_note(pub_id text, level int, source text) returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  new_id uuid;
begin
  if not private.is_member() then
    raise insufficient_privilege using message = 'not a member';
  end if;
  insert into public.busy_notes (pub_id, level, source)
  values (add_note.pub_id, add_note.level, add_note.source)
  returning id into new_id;
  insert into public.note_authors (note_id, person_id, night_id)
  values (new_id, auth.uid(), private.my_night());
  return new_id;
end;
$$;

-- False when it is too late, because after ten minutes a newer note is the way to correct it.
create function public.undo_note(note_id uuid) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  delete from public.busy_notes n
  using public.note_authors a
  where n.id = undo_note.note_id
    and a.note_id = n.id
    and a.person_id = auth.uid()
    and n.noted_at > now() - interval '10 minutes';
  return found;
end;
$$;

revoke all on function public.add_note(text, int, text), public.undo_note(uuid)
from public, anon, authenticated;
grant execute on function public.add_note(text, int, text), public.undo_note(uuid)
to authenticated;

-- Tidying up -------------------------------------------------------------------------------------

create function private.tidy_notes() returns void
language sql volatile security definer set search_path = ''
begin atomic
  delete from public.note_authors where forget_at <= now();
  delete from public.busy_notes where noted_at < now() - interval '12 months';
end;
revoke all on function private.tidy_notes() from public, anon, authenticated;

-- Every five minutes. The policy above already hides a name from the moment it runs out.
select cron.schedule('tidy-notes', '*/5 * * * *', 'select private.tidy_notes()');
