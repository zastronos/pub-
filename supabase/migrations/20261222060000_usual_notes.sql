-- How busy each pub usually is, worked out from the past year's notes.
--
-- A pub gets an average for a day and time once there are five notes for it, from three different
-- weeks. Until then the app goes by its own guide, in src/busyness/constants.ts. The times of day
-- are written there too, so change both together.

create view public.usual_notes with (security_invoker = true) as
with timed as (
  select
    pub_id,
    level,
    noted_at at time zone 'Europe/London' as noted,
    -- A night out runs until 6am, so half past midnight on Saturday is still Friday night.
    (noted_at at time zone 'Europe/London' - interval '6 hours')::date as evening
  from public.busy_notes
),
banded as (
  select pub_id, level, evening,
    case
      when extract(hour from noted) between 11 and 16 then 'day'
      when extract(hour from noted) between 17 and 19 then 'evening'
      when extract(hour from noted) >= 20 then 'night'
      when extract(hour from noted) = 0 then 'late'
    end as band
  from timed
),
-- Each date counts once, so that a lot of notes on one wild night do not decide what is usual.
dates as (
  select pub_id, evening, band, avg(level) as level, count(*) as notes
  from banded
  where band is not null
  group by pub_id, evening, band
)
select
  pub_id,
  extract(isodow from evening)::int as day,
  band,
  round(avg(level))::int as level
from dates
group by pub_id, extract(isodow from evening), band
having sum(notes) >= 5 and count(*) >= 3;

revoke all on public.usual_notes from anon, authenticated;
grant select on public.usual_notes to authenticated;
