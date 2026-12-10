-- Ngara Rewards: secure customer balances, atomic checkout redemption and automatic reversal.
-- Existing positive paid-order entries remain unchanged. Redemption entries are negative.

create or replace function public.get_shop_loyalty_balance(p_customer_email text)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum(points), 0)::integer
  from public.loyalty_points_ledger
  where customer_email = lower(trim(p_customer_email));
$$;

revoke all on function public.get_shop_loyalty_balance(text) from public, anon, authenticated;
grant execute on function public.get_shop_loyalty_balance(text) to service_role;

create or replace function public.redeem_shop_loyalty_points(
  p_order_id uuid,
  p_customer_email text,
  p_requested_points integer,
  p_max_discount_kes integer
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_email text := lower(trim(p_customer_email));
  available_points integer;
  redeem_points integer;
  order_email text;
  order_status text;
begin
  if normalized_email is null or normalized_email = ''
     or p_requested_points is null or p_requested_points < 1
     or p_max_discount_kes is null or p_max_discount_kes < 1 then
    return 0;
  end if;

  -- Serialize concurrent redemptions for the same customer.
  perform pg_advisory_xact_lock(hashtextextended(normalized_email, 0));

  select lower(trim(customer_email)), status
    into order_email, order_status
  from public.orders
  where id = p_order_id
  for update;

  if not found or order_email is distinct from normalized_email or order_status <> 'pending_payment' then
    raise exception 'Order is not eligible for loyalty redemption';
  end if;

  select coalesce(sum(points), 0)::integer
    into available_points
  from public.loyalty_points_ledger
  where customer_email = normalized_email;

  redeem_points := least(p_requested_points, greatest(available_points, 0), p_max_discount_kes);
  if redeem_points < 1 then
    return 0;
  end if;

  insert into public.loyalty_points_ledger(customer_email, order_id, points, reason)
  values (normalized_email, p_order_id, -redeem_points, 'checkout_redeem')
  on conflict (order_id, reason) do nothing;

  if not found then
    raise exception 'Loyalty points have already been reserved for this order';
  end if;

  update public.orders
  set amount_kes = greatest(1, amount_kes - redeem_points),
      discount_kes = coalesce(discount_kes, 0) + redeem_points
  where id = p_order_id;

  return redeem_points;
end;
$$;

revoke all on function public.redeem_shop_loyalty_points(uuid, text, integer, integer) from public, anon, authenticated;
grant execute on function public.redeem_shop_loyalty_points(uuid, text, integer, integer) to service_role;

-- If a reserved checkout is not paid, return its points exactly once.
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
      insert into public.loyalty_points_ledger(customer_email, order_id, points, reason)
      values (lower(trim(new.customer_email)), new.id, redeemed, 'checkout_redeem_refund')
      on conflict (order_id, reason) do nothing;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_refund_shop_loyalty_redemption on public.orders;
create trigger orders_refund_shop_loyalty_redemption
after update of status on public.orders
for each row execute function public.refund_shop_loyalty_redemption();
