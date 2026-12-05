-- Orders and M-PESA STK Push transactions.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(customer_name) between 1 and 100),
  customer_email text check (customer_email is null or char_length(customer_email) <= 255),
  customer_phone text not null check (char_length(customer_phone) between 10 and 15),
  items jsonb not null,
  amount_kes integer not null check (amount_kes > 0),
  status text not null default 'pending_payment' check (status in ('pending_payment','paid','payment_failed','cancelled')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create table if not exists public.mpesa_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  merchant_request_id text,
  checkout_request_id text unique,
  result_code integer,
  result_description text,
  mpesa_receipt_number text,
  transaction_date text,
  phone_number text not null,
  amount_kes integer not null check (amount_kes > 0),
  status text not null default 'initiated' check (status in ('initiated','pending','success','failed')),
  callback_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_created_at_idx on public.orders(created_at desc);
create index if not exists mpesa_payments_order_id_idx on public.mpesa_payments(order_id);
alter table public.orders enable row level security;
alter table public.mpesa_payments enable row level security;
-- No public/authenticated policies: all checkout and callback access is server-side via service role.
grant all on public.orders to service_role;
grant all on public.mpesa_payments to service_role;
