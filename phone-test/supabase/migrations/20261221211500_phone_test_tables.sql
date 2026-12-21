-- Throwaway tables for the iPhone test. Drop both when the test is done.
create table public.test_people (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 30),
  created_at timestamptz not null default now()
);
alter table public.test_people enable row level security;
revoke all on public.test_people from anon, authenticated;
grant select on public.test_people to authenticated;
grant insert (name) on public.test_people to authenticated;
create policy "people read only their own row" on public.test_people
  for select to authenticated using (id = (select auth.uid()));
create policy "people add only their own row" on public.test_people
  for insert to authenticated with check (id = (select auth.uid()));

-- Notification signing keys. No policies: only the server function can read this.
create table public.test_push_keys (
  id int primary key check (id = 1),
  public_key text not null,
  private_key text not null
);
alter table public.test_push_keys enable row level security;
revoke all on public.test_push_keys from anon, authenticated;
grant select, insert on public.test_push_keys to service_role;
