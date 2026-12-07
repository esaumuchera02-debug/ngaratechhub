-- Add a distinct fulfilment state for orders customers collect in store.
alter table public.orders
  drop constraint if exists orders_status_check;

alter table public.orders
  add constraint orders_status_check
  check (status in (
    'pending_payment',
    'paid',
    'payment_failed',
    'processing',
    'ready_for_collection',
    'ready_for_dispatch',
    'shipped',
    'delivered',
    'cancelled'
  ));
