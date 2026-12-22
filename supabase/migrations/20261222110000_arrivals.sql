-- Notifications that a friend has arrived at a pub.
--
-- The app saves where a person's phone can be reached. After a check-in it calls the `arrivals` edge
-- function, which asks here who to tell and sends the notifications. Phones can only be read by that
-- function, never through the app.

create table private.phones (
  -- One phone each, because an account is only ever signed in on one.
  -- Pointing at the sign-in rather than the person means that moving to a new phone forgets this one.
  person_id uuid primary key references auth.users (id) on delete cascade,
  -- Only the companies that deliver notifications, so that the function cannot be sent anywhere else.
  endpoint text not null unique check (
    char_length(endpoint) <= 1000 and endpoint ~ (
      '^https://(([a-z0-9-]+\.)*push\.apple\.com|fcm\.googleapis\.com'
      || '|updates\.push\.services\.mozilla\.com)/'
    )
  ),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}=?$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{22}(==)?$')
);

-- The pair of keys that proves a notification came from this app. The function makes them once.
create table private.push_keys (
  id int primary key default 1 check (id = 1),
  public_key text not null,
  private_key text not null
);

-- Each arrival is told once a night, however often someone checks out and in again.
create table private.told_arrivals (
  person_id uuid not null references public.people (id) on update cascade on delete cascade,
  night_id uuid not null references public.nights (id) on delete cascade,
  pub_id text not null references public.pubs (id) on delete cascade,
  primary key (person_id, night_id, pub_id)
);
create index told_arrivals_night_id_idx on private.told_arrivals (night_id);
create index told_arrivals_pub_id_idx on private.told_arrivals (pub_id);

alter table private.phones enable row level security;
alter table private.push_keys enable row level security;
alter table private.told_arrivals enable row level security;

-- What each person can do ------------------------------------------------------------------------

create function public.save_phone(endpoint text, p256dh text, auth text) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not private.is_member() then
    raise insufficient_privilege using message = 'not a member';
  end if;
  -- Someone else may have used this phone before.
  delete from private.phones p
  where p.endpoint = save_phone.endpoint and p.person_id <> auth.uid();
  insert into private.phones as p (person_id, endpoint, p256dh, auth)
  values (auth.uid(), save_phone.endpoint, save_phone.p256dh, save_phone.auth)
  on conflict (person_id) do update
  set endpoint = excluded.endpoint, p256dh = excluded.p256dh, auth = excluded.auth;
end;
$$;

create function public.forget_phone() returns void
language sql volatile security definer set search_path = ''
begin atomic
  delete from private.phones where person_id = (select auth.uid());
end;

revoke all on function public.save_phone(text, text, text), public.forget_phone()
from public, anon, authenticated;
grant execute on function public.save_phone(text, text, text), public.forget_phone()
to authenticated;

-- What only the `arrivals` function can do -------------------------------------------------------

-- The phones to tell about the pub this person is in. None if that has been told already.
create function public.claim_arrival(arrived_id uuid)
returns table (person text, pub text, pub_id text, endpoint text, p256dh text, auth text)
language plpgsql volatile security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  arrival public.check_ins;
begin
  select * into arrival from public.check_ins c
  where c.person_id = arrived_id and c.ends_at > now();
  if arrival is null then
    return;
  end if;
  insert into private.told_arrivals (person_id, night_id, pub_id)
  values (arrival.person_id, arrival.night_id, arrival.pub_id)
  on conflict do nothing;
  if not found then
    return;
  end if;
  return query
  select me.name, pub.name, pub.id, phone.endpoint, phone.p256dh, phone.auth
  from public.night_members friend
  join private.phones phone on phone.person_id = friend.person_id
  join public.people me on me.id = arrival.person_id
  join public.pubs pub on pub.id = arrival.pub_id
  where friend.night_id = arrival.night_id and friend.person_id <> arrival.person_id;
end;
$$;

-- For a phone that the delivery company says is gone.
create function public.drop_phone(gone_endpoint text) returns void
language sql volatile security definer set search_path = ''
begin atomic
  delete from private.phones where endpoint = gone_endpoint;
end;

create function public.read_push_keys() returns table (public_key text, private_key text)
language sql stable security definer set search_path = ''
begin atomic
  select k.public_key, k.private_key from private.push_keys k;
end;

-- If two calls race, the first pair is kept.
create function public.save_push_keys(new_public_key text, new_private_key text) returns void
language sql volatile security definer set search_path = ''
begin atomic
  insert into private.push_keys (public_key, private_key)
  values (new_public_key, new_private_key) on conflict do nothing;
end;

revoke all on function
  public.claim_arrival(uuid), public.drop_phone(text), public.read_push_keys(),
  public.save_push_keys(text, text)
from public, anon, authenticated;
grant execute on function
  public.claim_arrival(uuid), public.drop_phone(text), public.read_push_keys(),
  public.save_push_keys(text, text)
to service_role;
