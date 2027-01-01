-- Separate anonymous catalogue reads from authenticated admin role checks.
-- Anonymous visitors may read only active products and currently active bundles.
-- Admin reads are isolated to authenticated policies so anon never evaluates has_role().
-- Existing product write policies are left unchanged.

-- PRODUCTS
drop policy if exists "Public read active products" on public.products;
drop policy if exists "Admins read all products" on public.products;

create policy "Public read active products"
  on public.products
  for select
  to anon, authenticated
  using (active = true);

create policy "Admins read all products"
  on public.products
  for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- PRODUCT BUNDLES
drop policy if exists "Public read active bundles" on public.product_bundles;
drop policy if exists "Admins read all bundles" on public.product_bundles;

create policy "Public read active bundles"
  on public.product_bundles
  for select
  to anon, authenticated
  using (
    active = true
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at > now())
  );

-- Replace the previous FOR ALL policy with explicit admin policies. This keeps
-- admin access to inactive/future/expired bundles while making the read rule
-- independent from the public policy and preserving admin write capabilities.
drop policy if exists "Admins manage bundles" on public.product_bundles;

create policy "Admins read all bundles"
  on public.product_bundles
  for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Admins insert bundles"
  on public.product_bundles
  for insert
  to authenticated
  with check (public.has_role(auth.uid(), 'admin'));

create policy "Admins update bundles"
  on public.product_bundles
  for update
  to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create policy "Admins delete bundles"
  on public.product_bundles
  for delete
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- Ensure PostgREST picks up the updated policy definitions promptly.
notify pgrst, 'reload schema';
