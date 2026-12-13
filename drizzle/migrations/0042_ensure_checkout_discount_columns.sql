-- Ensure checkout's separate discount columns exist even when an earlier
-- deployment did not apply migration 0037. Safe to run after 0037 as well.
alter table public.orders
  add column if not exists welcome_discount_kes integer not null default 0
    check (welcome_discount_kes >= 0),
  add column if not exists loyalty_discount_kes integer not null default 0
    check (loyalty_discount_kes >= 0);

-- Backfill existing orders without changing walk-in counter discounts.
with redeemed as (
  select order_id, greatest(0, -sum(points))::integer / 10 as loyalty_kes
  from public.loyalty_points_ledger
  where order_id is not null and reason = 'checkout_redeem' and points < 0
  group by order_id
)
update public.orders o
set loyalty_discount_kes = coalesce(r.loyalty_kes, 0),
    welcome_discount_kes = case
      when not exists (
        select 1
        from jsonb_array_elements(
          case when jsonb_typeof(o.items) = 'array' then o.items else '[]'::jsonb end
        ) line
        where coalesce(line->>'sale_type', '') like 'walk_in%'
      )
      then greatest(0, coalesce(o.discount_kes, 0) - coalesce(r.loyalty_kes, 0))
      else 0
    end
from (
  select orders.id, coalesce(redeemed.loyalty_kes, 0) as loyalty_kes
  from public.orders
  left join redeemed on redeemed.order_id = orders.id
) r
where o.id = r.id
  and o.welcome_discount_kes = 0
  and o.loyalty_discount_kes = 0;

-- Keep first-order claims protected by the welcome component only.
drop index if exists public.orders_one_active_first_discount_per_email;
create unique index orders_one_active_first_discount_per_email
  on public.orders (lower(customer_email))
  where welcome_discount_kes > 0
    and customer_email is not null
    and (paid_at is not null or status = 'pending_payment');

drop index if exists public.orders_one_active_first_discount_per_phone;
create unique index orders_one_active_first_discount_per_phone
  on public.orders (customer_phone)
  where welcome_discount_kes > 0
    and customer_phone is not null
    and (paid_at is not null or status = 'pending_payment');

notify pgrst, 'reload schema';
