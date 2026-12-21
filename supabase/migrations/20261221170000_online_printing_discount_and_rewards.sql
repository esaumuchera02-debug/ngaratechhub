-- Online printing promotion and unified printing/shop rewards.
alter table public.orders
  add column if not exists online_printing_discount_kes integer not null default 0;

alter table public.orders
  drop constraint if exists orders_online_printing_discount_kes_nonnegative;
alter table public.orders
  add constraint orders_online_printing_discount_kes_nonnegative
  check (online_printing_discount_kes >= 0 and online_printing_discount_kes <= 500);

-- Reward-eligible spend includes all verified product and printing order lines.
-- The online printing promotion itself is calculated separately by the checkout server.
create or replace function public.eligible_order_reward_subtotal(p_items jsonb)
returns numeric
language sql
immutable
set search_path = public
as $$
  select coalesce(sum(
    case
      when jsonb_typeof(line) = 'object'
        and (
          (line ? 'product_id' and coalesce(line->>'product_id', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
          or nullif(line->>'service_key', '') is not null
        )
        and coalesce(line->>'unit_price_kes', '') ~ '^[0-9]+(\.[0-9]+)?$'
        and coalesce(line->>'quantity', '') ~ '^[0-9]+$'
      then greatest((line->>'unit_price_kes')::numeric, 0)
           * greatest((line->>'quantity')::numeric, 0)
      else 0
    end
  ), 0)
  from jsonb_array_elements(
    case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end
  ) as entries(line);
$$;

create or replace function public.award_shop_loyalty_points()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  eligible_spend numeric;
  earned integer;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'paid' then return new; end if;
  elsif new.status <> 'paid' or old.status is not distinct from 'paid' then
    return new;
  end if;

  eligible_spend := least(public.eligible_order_reward_subtotal(new.items), greatest(coalesce(new.amount_kes, 0) - coalesce(new.delivery_fee_kes, 0), 0));
  earned := floor(greatest(coalesce(eligible_spend, 0), 0) / 100.0)::integer;

  if earned > 0 and new.customer_email is not null then
    insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
    values (
      lower(trim(new.customer_email)),
      public.normalize_kenyan_loyalty_phone(new.customer_phone),
      new.id,
      earned,
      'paid_order_earn'
    )
    on conflict (order_id, reason) do nothing;
  end if;
  return new;
end;
$$;

revoke execute on function public.award_shop_loyalty_points() from public, anon, authenticated;
notify pgrst, 'reload schema';
