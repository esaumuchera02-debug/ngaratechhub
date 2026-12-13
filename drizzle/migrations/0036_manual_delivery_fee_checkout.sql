-- Delivery fees are confirmed manually after checkout and paid directly to the rider.
alter table public.orders
  add column if not exists delivery_zone text;

alter table public.orders
  add constraint orders_delivery_zone_valid
  check (delivery_zone is null or delivery_zone in ('ngara_cbd', 'other_nairobi', 'outside_nairobi'));

-- The checkout no longer uses Google Routes or the cached road-distance quotes.
drop table if exists public.delivery_quote_cache;
