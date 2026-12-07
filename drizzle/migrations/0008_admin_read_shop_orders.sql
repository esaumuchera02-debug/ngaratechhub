-- Allow authenticated administrators to view shop orders in the dashboard.
-- Orders remain private: customers and anonymous visitors receive no read access.
grant select on public.orders to authenticated;

create policy "Admins read shop orders"
  on public.orders
  for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));
