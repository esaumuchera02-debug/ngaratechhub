-- Bind checkout verification to an unguessable browser-session identifier.
-- This isolates failed attempts and active codes between different visitors who
-- happen to know the same email address and phone number.
delete from public.checkout_email_verifications;
alter table public.checkout_email_verifications
  add column if not exists session_hash text;
update public.checkout_email_verifications set session_hash = repeat('0', 64) where session_hash is null;
alter table public.checkout_email_verifications alter column session_hash set not null;
alter table public.checkout_email_verifications drop constraint if exists checkout_email_verifications_pkey;
alter table public.checkout_email_verifications
  add constraint checkout_email_verifications_pkey primary key (email, session_hash);

delete from public.checkout_email_verified_tokens;
alter table public.checkout_email_verified_tokens
  add column if not exists session_hash text;
update public.checkout_email_verified_tokens set session_hash = repeat('0', 64) where session_hash is null;
alter table public.checkout_email_verified_tokens alter column session_hash set not null;

drop function if exists public.reserve_checkout_email_verification(text, text, text, timestamptz);
create or replace function public.reserve_checkout_email_verification(
  p_email text,
  p_phone text,
  p_session_hash text,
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
  if auth.role() is distinct from 'service_role'
     or p_email is null or length(p_email) > 255
     or p_phone is null or length(p_phone) > 16
     or p_session_hash is null or length(p_session_hash) <> 64
     or p_code_hash is null or length(p_code_hash) <> 64
     or p_expires_at is null or p_expires_at <= now()
     or p_expires_at > now() + interval '15 minutes' then
    return false;
  end if;

  insert into public.checkout_email_verifications(email, phone, session_hash, code_hash, expires_at, attempts, created_at)
  values (lower(trim(p_email)), p_phone, p_session_hash, p_code_hash, p_expires_at, 0, now())
  on conflict (email, session_hash) do update
    set phone = excluded.phone,
        code_hash = excluded.code_hash,
        expires_at = excluded.expires_at,
        attempts = 0,
        created_at = now()
    where public.checkout_email_verifications.expires_at <= now()
  returning true into v_reserved;

  return coalesce(v_reserved, false);
end;
$$;
revoke all on function public.reserve_checkout_email_verification(text, text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.reserve_checkout_email_verification(text, text, text, text, timestamptz) to service_role;

create or replace function public.increment_checkout_email_attempt(
  p_email text,
  p_session_hash text,
  p_code_hash text
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_attempts integer;
begin
  if auth.role() is distinct from 'service_role'
     or p_email is null or length(p_email) > 255
     or p_session_hash is null or length(p_session_hash) <> 64
     or p_code_hash is null or length(p_code_hash) <> 64 then
    return null;
  end if;

  update public.checkout_email_verifications
     set attempts = least(attempts + 1, 5)
   where email = lower(trim(p_email))
     and session_hash = p_session_hash
     and code_hash = p_code_hash
     and attempts < 5
  returning attempts into v_attempts;

  return v_attempts;
end;
$$;
revoke all on function public.increment_checkout_email_attempt(text, text, text) from public, anon, authenticated;
grant execute on function public.increment_checkout_email_attempt(text, text, text) to service_role;

-- Anonymous visitors must never receive exact co-purchase volumes. The function
-- still ranks recommendations internally and requires at least three paid orders.
drop function if exists public.get_frequently_bought_together(uuid, integer);
create function public.get_frequently_bought_together(
  p_product_id uuid,
  p_limit integer default 4
)
returns table(product_id uuid)
language sql
stable
security definer
set search_path = public
as $$
  with paid_lines as (
    select o.id as order_id,
           (line->>'product_id')::uuid as product_id
    from public.orders o
    cross join lateral jsonb_array_elements(case when jsonb_typeof(o.items) = 'array' then o.items else '[]'::jsonb end) line
    where o.paid_at is not null
      and line ? 'product_id'
  ),
  target_orders as (
    select distinct order_id from paid_lines where product_id = p_product_id
  ),
  ranked_products as (
    select pl.product_id, count(distinct pl.order_id) as internal_count
    from paid_lines pl
    join target_orders t on t.order_id = pl.order_id
    join public.products p on p.id = pl.product_id and p.active = true and p.in_stock = true
    where pl.product_id <> p_product_id
    group by pl.product_id
    having count(distinct pl.order_id) >= 3
  )
  select rp.product_id
  from ranked_products rp
  order by rp.internal_count desc, rp.product_id
  limit greatest(1, least(coalesce(p_limit, 4), 8));
$$;
revoke all on function public.get_frequently_bought_together(uuid, integer) from public;
grant execute on function public.get_frequently_bought_together(uuid, integer) to anon, authenticated, service_role;

-- Reassert private customer preferences and abandoned-cart records.
revoke all on public.customer_preferences, public.abandoned_carts from public, anon, authenticated;
grant all on public.customer_preferences, public.abandoned_carts to service_role;


-- Store product image object paths instead of long-lived signed URLs. Active
-- catalogue images are signed by the server for one hour; archived products
-- are no longer issued fresh image URLs.
create or replace function public.nth_product_image_path(p_value text)
returns text language sql immutable set search_path = public as $$
  select case
    when p_value ~* '^https?://[^/]+/storage/v1/object/sign/product-images/'
      then regexp_replace(p_value, '^https?://[^/]+/storage/v1/object/sign/product-images/([^?]+).*$','\1')
    else p_value
  end;
$$;

update public.products
set image_url = public.nth_product_image_path(image_url)
where image_url ~* '^https?://[^/]+/storage/v1/object/sign/product-images/';

update public.products p
set colour_images = (
  select coalesce(jsonb_object_agg(k, to_jsonb(public.nth_product_image_path(v))), '{}'::jsonb)
  from jsonb_each_text(coalesce(p.colour_images, '{}'::jsonb)) as colours(k, v)
)
where p.colour_images is not null;

update public.products p
set variant_images = (
  select coalesce(jsonb_object_agg(model, colour_map), '{}'::jsonb)
  from (
    select model, jsonb_object_agg(colour, to_jsonb(public.nth_product_image_path(value))) as colour_map
    from jsonb_each(coalesce(p.variant_images, '{}'::jsonb)) as models(model, images)
    cross join lateral jsonb_each_text(models.images) as colours(colour, value)
    group by model
  ) nested
)
where p.variant_images is not null;

drop function public.nth_product_image_path(text);


-- Cache only keyed geocodes, never raw customer addresses. This allows the
-- server to verify a 35 km Nairobi radius before calling Google Routes.
create table if not exists public.delivery_geocode_cache (
  key_hash text primary key check (length(key_hash) = 64),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  cached_at timestamptz not null default now()
);
alter table public.delivery_geocode_cache enable row level security;
revoke all on public.delivery_geocode_cache from public, anon, authenticated;
grant all on public.delivery_geocode_cache to service_role;
create index if not exists delivery_geocode_cache_cached_at_idx
  on public.delivery_geocode_cache(cached_at);
