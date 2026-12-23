-- Query indexes for customer account, receipt and rewards lookups.
-- These indexes are deliberately additive and do not change RLS or payment state.
create index if not exists orders_customer_phone_created_at_idx
  on public.orders (customer_phone, created_at desc);
create index if not exists orders_customer_email_created_at_idx
  on public.orders (customer_email, created_at desc);
create index if not exists mpesa_payments_order_status_created_at_idx
  on public.mpesa_payments (order_id, status, created_at desc);
create index if not exists loyalty_points_ledger_email_created_at_idx
  on public.loyalty_points_ledger (customer_email, created_at desc);
create index if not exists loyalty_points_ledger_phone_created_at_idx
  on public.loyalty_points_ledger (customer_phone, created_at desc);
create index if not exists enquiries_kind_email_created_at_idx
  on public.enquiries (kind, email, created_at desc);
