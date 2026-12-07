-- Keep cancellation and refund tracking separate from the payment status.
alter table public.orders
  add column if not exists cancellation_reason text,
  add column if not exists refund_status text,
  add column if not exists refund_reference text,
  add column if not exists refunded_at timestamptz;

alter table public.orders
  drop constraint if exists orders_refund_status_check;

alter table public.orders
  add constraint orders_refund_status_check
  check (refund_status is null or refund_status in ('pending', 'completed', 'not_required'));
