-- What a pint costs in each pub, averaged over what people have paid lately.
--
-- Up to five prices from the last 30 days count, so a price rise shows through as old ones drop out.
-- When there are none that recent, the newest price of any age stands alone. A real price from a while
-- ago is still a better guide than an estimate.

create view public.average_prices with (security_invoker = true) as
with numbered as (
  select pub_id, pence, noted_at,
    row_number() over (partition by pub_id order by noted_at desc) as nth
  from public.prices
)
select
  pub_id,
  round(avg(pence))::int as pence,
  count(*)::int as price_count,
  (array_agg(pence order by nth))[1] as latest_pence,
  max(noted_at) as noted_at
from numbered
where nth = 1 or (nth <= 5 and noted_at > now() - interval '30 days')
group by pub_id;

revoke all on public.average_prices from anon, authenticated;
grant select on public.average_prices to authenticated;
