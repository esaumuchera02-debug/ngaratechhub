alter table public.product_reviews add column if not exists customer_phone text;

-- Let authenticated administrators review every moderation state while keeping
-- pending and rejected reviews hidden from ordinary customers.
drop policy if exists "Admins read all product reviews" on public.product_reviews;
create policy "Admins read all product reviews" on public.product_reviews
  for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));
