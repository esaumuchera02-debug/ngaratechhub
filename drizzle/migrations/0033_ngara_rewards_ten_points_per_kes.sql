-- Ngara Rewards conversion update: 10 points = KES 1.
-- Existing point balances and ledger history remain untouched.
-- Redemption reserves points in multiples of 10 so every redeemed point has a
-- clear whole-KES discount and no points are consumed for a zero-value discount.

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
  discount_kes integer;
  order_email text;
  order_status text;
begin
  if normalized_email is null or normalized_email = ''
     or p_requested_points is null or p_requested_points < 1
     or p_max_discount_kes is null or p_max_discount_kes < 1 then
    return 0;
  end if;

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

  -- One whole KES discount requires 10 points. Cap points by both balance
  -- and the eligible subtotal remaining after any first-order discount.
  redeem_points := floor(least(
    p_requested_points,
    greatest(available_points, 0),
    p_max_discount_kes * 10
  ) / 10.0)::integer * 10;

  if redeem_points < 10 then
    return 0;
  end if;

  discount_kes := redeem_points / 10;

  insert into public.loyalty_points_ledger(customer_email, order_id, points, reason)
  values (normalized_email, p_order_id, -redeem_points, 'checkout_redeem')
  on conflict (order_id, reason) do nothing;

  if not found then
    raise exception 'Loyalty points have already been reserved for this order';
  end if;

  update public.orders
  set amount_kes = greatest(1, amount_kes - discount_kes),
      discount_kes = coalesce(discount_kes, 0) + discount_kes
  where id = p_order_id;

  return redeem_points;
end;
$$;

revoke all on function public.redeem_shop_loyalty_points(uuid, text, integer, integer) from public, anon, authenticated;
grant execute on function public.redeem_shop_loyalty_points(uuid, text, integer, integer) to service_role;

notify pgrst, 'reload schema';
