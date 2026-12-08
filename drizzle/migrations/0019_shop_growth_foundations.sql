-- Shop growth foundations: curated bundles, moderated reviews, loyalty and consent-based cart recovery.
-- Private customer records are service-role only. Public review submissions are held for moderation.

create table if not exists public.product_bundles (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 100),
  description text check (description is null or char_length(description) <= 500),
  product_ids uuid[] not null check (cardinality(product_ids) between 2 and 8),
  bundle_price numeric(10,2) not null check (bundle_price > 0),
  active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
alter table public.product_bundles enable row level security;
grant select on public.product_bundles to anon, authenticated;
grant insert, update, delete on public.product_bundles to authenticated;
grant all on public.product_bundles to service_role;
create policy "Public read active bundles" on public.product_bundles
  for select to anon, authenticated using (
    active = true and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
    or public.has_role(auth.uid(), 'admin')
  );
create policy "Admins manage bundles" on public.product_bundles
  for all to authenticated using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  customer_name text not null check (char_length(customer_name) between 1 and 80),
  customer_email text not null check (char_length(customer_email) between 3 and 255),
  rating smallint not null check (rating between 1 and 5),
  review_text text not null check (char_length(review_text) between 10 and 1200),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  verified_purchase boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists product_reviews_product_status_idx on public.product_reviews(product_id, status, created_at desc);
alter table public.product_reviews enable row level security;
grant select, insert on public.product_reviews to anon, authenticated;
grant update on public.product_reviews to authenticated;
grant all on public.product_reviews to service_role;
create policy "Public read approved product reviews" on public.product_reviews
  for select to anon, authenticated using (status = 'approved');
create policy "Customers submit pending product reviews" on public.product_reviews
  for insert to anon, authenticated with check (status = 'pending' and verified_purchase = false and order_id is null);
create policy "Admins moderate product reviews" on public.product_reviews
  for update to authenticated using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- Customer marketing preferences and loyalty ledger are private and must only be
-- written by trusted server functions after explicit consent / verified purchases.
create table if not exists public.customer_preferences (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  phone text not null,
  marketing_opt_in boolean not null default false,
  abandoned_cart_opt_in boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (email, phone)
);
alter table public.customer_preferences enable row level security;
revoke all on public.customer_preferences from public, anon, authenticated;
grant all on public.customer_preferences to service_role;

create table if not exists public.loyalty_points_ledger (
  id uuid primary key default gen_random_uuid(),
  customer_email text not null,
  order_id uuid references public.orders(id) on delete set null,
  points integer not null check (points <> 0),
  reason text not null check (char_length(reason) between 3 and 120),
  created_at timestamptz not null default now(),
  unique (order_id, reason)
);
create index if not exists loyalty_points_email_created_idx on public.loyalty_points_ledger(customer_email, created_at desc);
alter table public.loyalty_points_ledger enable row level security;
revoke all on public.loyalty_points_ledger from public, anon, authenticated;
grant all on public.loyalty_points_ledger to service_role;

create table if not exists public.abandoned_carts (
  id uuid primary key default gen_random_uuid(),
  customer_email text not null,
  customer_phone text not null,
  customer_name text,
  cart_items jsonb not null,
  subtotal_kes integer not null check (subtotal_kes > 0),
  recovery_token_hash text not null unique,
  consented_at timestamptz not null,
  last_reminder_at timestamptz,
  recovered_order_id uuid references public.orders(id) on delete set null,
  status text not null default 'open' check (status in ('open','recovered','dismissed','expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists abandoned_carts_open_created_idx on public.abandoned_carts(status, created_at)
  where status = 'open';
alter table public.abandoned_carts enable row level security;
revoke all on public.abandoned_carts from public, anon, authenticated;
grant all on public.abandoned_carts to service_role;

-- Loyalty rewards are earned from successful paid orders only; no client-side
-- balance or discount is trusted by checkout.
