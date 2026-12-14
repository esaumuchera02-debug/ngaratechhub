-- Keep the welcome promotion and Ngara Rewards redemption auditable separately.
-- discount_kes remains the backwards-compatible combined discount total used by
-- receipts, reporting and the first-order uniqueness guard.
alter table public.orders
  add column if not exists welcome_discount_kes integer not null default 0
    check (welcome_discount_kes >= 0),
  add column if not exists loyalty_discount_kes integer not null default 0
    check (loyalty_discount_kes >= 0);

-- Historical pending checkouts are not permanent welcome-offer reservations.
-- STK prompts expire quickly; release reservations older than 30 minutes so
-- abandoned/test attempts cannot block a customer's next checkout. Keep the
-- combined discount_kes unchanged for receipts and historical reporting.
update public.orders
set welcome_discount_kes = 0
where status = 'pending_payment'
  and created_at < now() - interval '30 minutes';

-- Backfill the loyalty component from the immutable ledger. Only successfully
-- paid, non-counter orders are eligible for historical welcome-offer backfill.
-- New pending checkouts explicitly write welcome_discount_kes at creation.
with redeemed as (
  select order_id, greatest(0, -sum(points))::integer / 10 as loyalty_kes
  from public.loyalty_points_ledger
  where order_id is not null and reason = 'checkout_redeem' and points < 0
  group by order_id
)
update public.orders o
set loyalty_discount_kes = coalesce(r.loyalty_kes, 0),
    welcome_discount_kes = case
      when o.paid_at is not null
        and not exists (
          select 1
          from jsonb_array_elements(
            case when jsonb_typeof(o.items) = 'array' then o.items else '[]'::jsonb end
          ) line
          where coalesce(line->>'sale_type', '') like 'walk_in%'
        )
        then greatest(0, coalesce(o.discount_kes, 0) - coalesce(r.loyalty_kes, 0))
      else 0
    end
from (select id, coalesce(loyalty_kes, 0) as loyalty_kes from public.orders left join redeemed on redeemed.order_id = orders.id) r
where o.id = r.id
  and o.welcome_discount_kes = 0
  and o.loyalty_discount_kes = 0;

-- Only the welcome promotion reserves the first-order offer. Loyalty-only
-- redemptions must not consume the welcome discount entitlement.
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

create or replace function public.redeem_shop_loyalty_points(
  p_order_id uuid,
  p_customer_email text,
  p_requested_points integer,
  p_max_discount_kes integer,
  p_customer_phone text default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_email text := nullif(lower(trim(coalesce(p_customer_email, ''))), '');
  normalized_phone text := public.normalize_kenyan_loyalty_phone(p_customer_phone);
  available_points integer;
  redeem_points integer;
  loyalty_discount integer;
  order_email text;
  order_phone text;
  order_status text;
  lock_key text;
begin
  if (normalized_email is null and normalized_phone is null)
     or p_requested_points is null or p_requested_points < 1
     or p_max_discount_kes is null or p_max_discount_kes < 1 then
    return 0;
  end if;

  lock_key := coalesce(normalized_phone, normalized_email);
  perform pg_advisory_xact_lock(hashtextextended(lock_key, 0));

  select nullif(lower(trim(coalesce(customer_email, ''))), ''),
         public.normalize_kenyan_loyalty_phone(customer_phone),
         status
    into order_email, order_phone, order_status
  from public.orders
  where id = p_order_id
  for update;

  if not found
     or order_status <> 'pending_payment'
     or (normalized_phone is not null and order_phone is distinct from normalized_phone)
     or (normalized_phone is null and order_email is distinct from normalized_email) then
    raise exception 'Order is not eligible for loyalty redemption';
  end if;

  if normalized_phone is not null then
    select coalesce(sum(points), 0)::integer into available_points
    from public.loyalty_points_ledger
    where customer_phone = normalized_phone;
  else
    select coalesce(sum(points), 0)::integer into available_points
    from public.loyalty_points_ledger
    where customer_email = normalized_email and customer_phone is null;
  end if;

  redeem_points := floor(least(
    p_requested_points,
    greatest(available_points, 0),
    p_max_discount_kes * 10
  ) / 10.0)::integer * 10;

  if redeem_points < 10 then return 0; end if;
  loyalty_discount := redeem_points / 10;

  insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
  values (normalized_email, normalized_phone, p_order_id, -redeem_points, 'checkout_redeem')
  on conflict (order_id, reason) do nothing;

  if not found then
    raise exception 'Loyalty points have already been reserved for this order';
  end if;

  update public.orders as target_order
  set amount_kes = greatest(1, target_order.amount_kes - loyalty_discount),
      discount_kes = coalesce(target_order.discount_kes, 0) + loyalty_discount,
      loyalty_discount_kes = coalesce(target_order.loyalty_discount_kes, 0) + loyalty_discount
  where target_order.id = p_order_id;

  return redeem_points;
end;
$$;

revoke all on function public.redeem_shop_loyalty_points(uuid, text, integer, integer, text) from public, anon, authenticated;
grant execute on function public.redeem_shop_loyalty_points(uuid, text, integer, integer, text) to service_role;

notify pgrst, 'reload schema';
