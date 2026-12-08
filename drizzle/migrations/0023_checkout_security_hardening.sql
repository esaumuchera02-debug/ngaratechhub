-- Prevent parallel first-order promotions from being redeemed more than once
-- for the same normalized email address or M-PESA phone number. Pending claims
-- reserve the offer; paid orders keep the reservation permanently.
create unique index if not exists orders_one_active_first_discount_per_email
  on public.orders (lower(customer_email))
  where discount_kes > 0
    and customer_email is not null
    and (paid_at is not null or status = 'pending_payment');

create unique index if not exists orders_one_active_first_discount_per_phone
  on public.orders (customer_phone)
  where discount_kes > 0
    and customer_phone is not null
    and (paid_at is not null or status = 'pending_payment');

-- has_role may be used by an authenticated client only to inspect its own role.
-- Trusted server-side code uses service_role for cross-user checks.
revoke all on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
