-- Record how counter sales were paid so receipts can show Cash, Direct Till or M-PESA.
alter table public.orders
  add column if not exists payment_method text,
  add column if not exists payment_reference text;
-- Walk-in cash/till transactions may not have a customer phone number.
alter table public.orders alter column customer_phone drop not null;
alter table public.orders drop constraint if exists orders_customer_phone_check;
alter table public.orders add constraint orders_customer_phone_check
  check (customer_phone is null or char_length(customer_phone) between 10 and 15);
