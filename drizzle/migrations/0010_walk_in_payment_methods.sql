-- Record how counter sales were paid so receipts can show Cash, Direct Till or M-PESA.
alter table public.orders
  add column if not exists payment_method text,
  add column if not exists payment_reference text;
