-- Persist the online-only 5% product discount on each order.
alter table public.orders
  add column if not exists discount_kes integer not null default 0
    check (discount_kes >= 0);
