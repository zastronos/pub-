-- What a pint of the house lager costs in each pub.
--
-- Every price is kept, and the newest one counts. Nobody's name is stored with a price, so the
-- history says nothing about who was where.

create table public.prices (
  -- Only the phone that added a price is told its ID, which is what lets it undo a slip.
  id uuid primary key default gen_random_uuid(),
  pub_id text not null references public.pubs (id) on delete cascade,
  -- Wide enough for any real pint, and narrow enough to catch a missed decimal point.
  pence int not null check (pence between 100 and 1500),
  noted_at timestamptz not null default now()
);
create index prices_pub_id_noted_at_idx on public.prices (pub_id, noted_at desc);

alter table public.prices enable row level security;
revoke all on public.prices from anon, authenticated;
grant select (pub_id, pence, noted_at) on public.prices to authenticated;

create policy "members see every price" on public.prices
  for select to authenticated
  using ((select private.is_member()));

create view public.latest_prices with (security_invoker = true) as
select distinct on (pub_id) pub_id, pence, noted_at
from public.prices
order by pub_id, noted_at desc;
revoke all on public.latest_prices from anon, authenticated;
grant select on public.latest_prices to authenticated;

create function public.add_price(pub_id text, pence int) returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  new_id uuid;
begin
  if not private.is_member() then
    raise insufficient_privilege using message = 'not a member';
  end if;
  insert into public.prices (pub_id, pence)
  values (add_price.pub_id, add_price.pence)
  returning id into new_id;
  return new_id;
end;
$$;

-- False when it is too late, because ten minutes on the price is part of the history.
create function public.undo_price(price_id uuid) returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  delete from public.prices
  where id = undo_price.price_id
    and noted_at > now() - interval '10 minutes'
    and private.is_member();
  return found;
end;
$$;

revoke all on function public.add_price(text, int), public.undo_price(uuid)
from public, anon, authenticated;
grant execute on function public.add_price(text, int), public.undo_price(uuid) to authenticated;
