-- Make checkout redemption use the same phone-first identity as earning and the portal.
-- The legacy four-argument RPC is removed so callers cannot continue redeeming
-- against an email-only balance after this migration is applied.

drop function if exists public.redeem_shop_loyalty_points(uuid, text, integer, integer);

create function public.redeem_shop_loyalty_points(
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
  loyalty_discount_kes integer;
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

  -- Phone is the primary key. Email-only legacy history is used only when
  -- no valid phone was supplied; ambiguous historical records are not auto-merged.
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
  loyalty_discount_kes := redeem_points / 10;

  insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
  values (normalized_email, normalized_phone, p_order_id, -redeem_points, 'checkout_redeem')
  on conflict (order_id, reason) do nothing;

  if not found then
    raise exception 'Loyalty points have already been reserved for this order';
  end if;

  update public.orders as target_order
  set amount_kes = greatest(1, target_order.amount_kes - loyalty_discount_kes),
      discount_kes = coalesce(target_order.discount_kes, 0) + loyalty_discount_kes
  where target_order.id = p_order_id;

  return redeem_points;
end;
$$;

revoke all on function public.redeem_shop_loyalty_points(uuid, text, integer, integer, text) from public, anon, authenticated;
grant execute on function public.redeem_shop_loyalty_points(uuid, text, integer, integer, text) to service_role;

create or replace function public.refund_shop_loyalty_redemption()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  redeemed integer;
begin
  if new.status in ('payment_failed', 'cancelled')
     and old.status = 'pending_payment'
     and new.status is distinct from old.status then
    select coalesce(-sum(points), 0)::integer
      into redeemed
    from public.loyalty_points_ledger
    where order_id = new.id and reason = 'checkout_redeem' and points < 0;

    if redeemed > 0 then
      insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
      values (
        nullif(lower(trim(coalesce(new.customer_email, ''))), ''),
        public.normalize_kenyan_loyalty_phone(new.customer_phone),
        new.id, redeemed, 'checkout_redeem_refund'
      )
      on conflict (order_id, reason) do nothing;
    end if;
  end if;
  return new;
end;
$$;

notify pgrst, 'reload schema';
