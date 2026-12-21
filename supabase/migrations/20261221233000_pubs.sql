-- The pubs. Kept by hand, in migrations, because the list is short.

create table public.pubs (
  -- Our own ID, so that the app does not depend on any map company's.
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  town text not null,
  name text not null,
  area text not null,
  address text not null,
  postcode text not null,
  latitude double precision not null check (latitude between 54 and 61),
  longitude double precision not null check (longitude between -9 and 0),
  -- False when the position is only the middle of the postcode.
  position_is_exact boolean not null
);

alter table public.pubs enable row level security;
revoke all on public.pubs from anon, authenticated;
grant select on public.pubs to authenticated;

create policy "members see every pub" on public.pubs
  for select to authenticated
  using ((select private.is_member()));

-- Exact positions are from OpenStreetMap, and the rest are from postcodes.io.
insert into public.pubs
  (id, town, name, area, address, postcode, latitude, longitude, position_is_exact)
values
  ('bar-6', 'Wishaw', 'Bar 6', 'Town centre', '6 Hill Street', 'ML2 7AT', 55.774074, -3.922625, false),
  ('commercial-hotel', 'Wishaw', 'The Commercial Hotel', 'Town centre', '420 Main Street', 'ML2 7NG', 55.777047, -3.92707, true),
  ('corrigans', 'Wishaw', 'Corrigan’s', 'Town centre', '2 Caledonian Road', 'ML2 8AR', 55.773047, -3.920533, false),
  ('girdwoods', 'Wishaw', 'Girdwoods Bar', 'Town centre', '180 Hill Street', 'ML2 7AS', 55.772675, -3.92508, true),
  ('imperial', 'Wishaw', 'The Imperial Bar', 'Town centre', '121 Main Street', 'ML2 7AU', 55.775074, -3.922514, false),
  ('melody', 'Wishaw', 'The Melody Bar', 'Town centre', '20 Caledonian Road', 'ML2 8AR', 55.773047, -3.920533, false),
  ('rosss', 'Wishaw', 'Ross’s Bar', 'Town centre', '17 Stewarton Street', 'ML2 8AA', 55.773028, -3.918284, false),
  ('wishaw-malt', 'Wishaw', 'The Wishaw Malt', 'Town centre', '62-66 Kirk Road', 'ML2 7BL', 55.773764, -3.918203, true),
  ('auld-hoose', 'Wishaw', 'The Auld Hoose', 'Cambusnethan', '36 Cambusnethan Street', 'ML2 8NN', 55.777667, -3.900829, false),
  ('horse-and-anchor', 'Wishaw', 'Horse & Anchor', 'Cambusnethan', '208-210 Cambusnethan Street', 'ML2 8PW', 55.778472, -3.89642, false),
  ('king-lud', 'Wishaw', 'King Lud', 'Craigneuk', '9 Craigneuk Street', 'ML2 7XD', 55.780806, -3.957881, false),
  ('cherry-tree', 'Wishaw', 'Cherry Tree', 'Netherton', '259 Netherton Road', 'ML2 0BP', 55.7703, -3.955572, true),
  ('clydesdale', 'Wishaw', 'The Clydesdale Bar', 'Overtown', '131 Main Street', 'ML2 0QF', 55.754863, -3.909806, false),
  ('robins', 'Wishaw', 'Robin’s Bar', 'Newmains', '71 Abernethyn Road', 'ML2 9NB', 55.78901, -3.87323, false),
  ('ravens-cliff', 'Wishaw', 'Raven’s Cliff', 'Motherwell side', 'Prospecthill Road', 'ML1 2TZ', 55.794584, -3.966016, true);
