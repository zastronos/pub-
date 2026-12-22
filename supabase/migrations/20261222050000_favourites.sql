-- A copy of each person's favourite pubs, so that a sign-in code brings them to a new phone.
--
-- They are on the person's own row, which moves with the account. Friends cannot see them, because
-- the only columns of `people` that anyone can read are the ID and the name.

alter table public.people add column favourite_pubs text[] not null default '{}';

create function public.my_favourites() returns text[]
language sql stable security definer set search_path = ''
return (select p.favourite_pubs from public.people p where p.id = (select auth.uid()));

-- Replaces the whole list. Anything that is not a pub is left out, which also keeps the list short.
create function public.save_favourites(pub_ids text[]) returns void
language sql volatile security definer set search_path = ''
begin atomic
  update public.people set favourite_pubs = array(
    select p.id from public.pubs p where p.id = any (save_favourites.pub_ids) order by p.id
  )
  where id = (select auth.uid());
end;

revoke all on function public.my_favourites(), public.save_favourites(text[])
from public, anon, authenticated;
grant execute on function public.my_favourites(), public.save_favourites(text[]) to authenticated;
