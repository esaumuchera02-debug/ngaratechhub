-- Bind online M-PESA retries to the original checkout browser session.
-- Only a hash of the one-time random token is stored; never persist the raw token.
alter table public.orders
  add column if not exists payment_retry_token_hash text,
  add column if not exists payment_retry_count integer not null default 0,
  add column if not exists payment_retry_last_at timestamptz;

alter table public.orders
  drop constraint if exists orders_payment_retry_count_check;
alter table public.orders
  add constraint orders_payment_retry_count_check
  check (payment_retry_count between 0 and 3);

create index if not exists orders_payment_retry_token_hash_idx
  on public.orders (payment_retry_token_hash)
  where payment_retry_token_hash is not null;

