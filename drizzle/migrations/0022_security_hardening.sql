-- Security hardening for public checkout endpoints.
-- Apply through the Supabase SQL editor before deploying the matching application code.

-- has_role already limits non-service callers to their own auth.uid() in migration 0016.
-- Remove the default PUBLIC execute grant so anonymous callers cannot probe role membership.
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- Atomically reserve/update an email OTP only when the previous active code is outside
-- the 60-second resend cooldown. This prevents concurrent requests overwriting each other.
create or replace function public.reserve_checkout_email_verification(
  p_email text,
  p_phone text,
  p_code_hash text,
  p_expires_at timestamptz
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_reserved boolean;
begin
  if auth.role() <> 'service_role'
     or p_email is null or length(p_email) > 255
     or p_phone is null or length(p_phone) > 16
     or p_code_hash is null or length(p_code_hash) <> 64
     or p_expires_at is null or p_expires_at <= now()
     or p_expires_at > now() + interval '15 minutes' then
    return false;
  end if;

  insert into public.checkout_email_verifications(email, phone, code_hash, expires_at, attempts, created_at)
  values (lower(trim(p_email)), p_phone, p_code_hash, p_expires_at, 0, now())
  on conflict (email) do update
    set phone = excluded.phone,
        code_hash = excluded.code_hash,
        expires_at = excluded.expires_at,
        attempts = 0,
        created_at = now()
    where public.checkout_email_verifications.expires_at <= now()
       or public.checkout_email_verifications.created_at <= now() - interval '60 seconds'
  returning true into v_reserved;

  return coalesce(v_reserved, false);
end;
$$;
revoke all on function public.reserve_checkout_email_verification(text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.reserve_checkout_email_verification(text, text, text, timestamptz) to service_role;

-- Reassert private customer-data access boundaries. Public consent writes must go through
-- a trusted server path after the visitor's identity/checkout session is verified.
revoke all on public.customer_preferences from public, anon, authenticated;
revoke all on public.abandoned_carts from public, anon, authenticated;
grant all on public.customer_preferences to service_role;
grant all on public.abandoned_carts to service_role;

-- Cache successful Nairobi delivery quotes for 24 hours. The address itself is never stored;
-- only a server-side keyed hash and the resulting quote are retained.
create table if not exists public.delivery_quote_cache (
  key_hash text primary key check (length(key_hash) = 64),
  distance_km numeric(6,1) not null check (distance_km > 0 and distance_km <= 35),
  delivery_fee_kes integer not null check (delivery_fee_kes >= 150 and delivery_fee_kes <= 20000),
  cached_at timestamptz not null default now()
);
alter table public.delivery_quote_cache enable row level security;
revoke all on public.delivery_quote_cache from public, anon, authenticated;
grant all on public.delivery_quote_cache to service_role;
create index if not exists delivery_quote_cache_cached_at_idx
  on public.delivery_quote_cache(cached_at);

-- Clear any stale cache entries already present when this migration is applied.
delete from public.delivery_quote_cache where cached_at < now() - interval '30 days';
