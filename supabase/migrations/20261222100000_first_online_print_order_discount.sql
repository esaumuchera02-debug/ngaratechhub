-- Serialize concurrent first-online-print discount claims by both verified contacts.
-- A pending discounted order reserves the one-time offer until it is paid or fails.
create unique index if not exists orders_one_pending_print_offer_per_email_idx
  on public.orders (lower(customer_email))
  where status = 'pending_payment'
    and online_printing_discount_kes > 0
    and customer_email is not null;

create unique index if not exists orders_one_pending_print_offer_per_phone_idx
  on public.orders (customer_phone)
  where status = 'pending_payment'
    and online_printing_discount_kes > 0
    and customer_phone is not null;

notify pgrst, 'reload schema';
