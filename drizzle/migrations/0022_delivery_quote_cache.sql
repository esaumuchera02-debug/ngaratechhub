-- Road-distance quote cache. Cache misses and cache outages are handled by the
-- application by calculating a fresh Google Routes quote.
create table if not exists public.delivery_quote_cache (
  key_hash text primary key,
  distance_km numeric(8,1) not null check (distance_km > 0 and distance_km <= 35),
  delivery_fee_kes integer not null check (delivery_fee_kes >= 150 and delivery_fee_kes <= 20000),
  cached_at timestamptz not null default now()
);
create index if not exists delivery_quote_cache_cached_at_idx
  on public.delivery_quote_cache (cached_at);
alter table public.delivery_quote_cache enable row level security;
revoke all on public.delivery_quote_cache from public, anon, authenticated;
grant all on public.delivery_quote_cache to service_role;
