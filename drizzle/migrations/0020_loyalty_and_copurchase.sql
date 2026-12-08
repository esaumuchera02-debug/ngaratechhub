-- Complete the trusted foundations for repeat purchases and co-purchase recommendations.
-- Points are awarded by the database only when an order first transitions to paid.
create or replace function public.award_shop_loyalty_points()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  earned integer;
begin
  if tg_op = 'INSERT' then
    if new.status = 'paid' then
      earned := floor(greatest(coalesce(new.amount_kes, 0), 0) / 100.0)::integer;
    else
      earned := 0;
    end if;
  elsif new.status = 'paid' and old.status is distinct from 'paid' then
    earned := floor(greatest(coalesce(new.amount_kes, 0), 0) / 100.0)::integer;
  else
    earned := 0;
  end if;
  if earned > 0 and new.customer_email is not null then
    insert into public.loyalty_points_ledger(customer_email, order_id, points, reason)
    values (lower(trim(new.customer_email)), new.id, earned, 'paid_order_earn')
    on conflict (order_id, reason) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_award_shop_loyalty_points on public.orders;
create trigger orders_award_shop_loyalty_points
after insert or update of status on public.orders
for each row execute function public.award_shop_loyalty_points();

-- Recommendations expose product IDs and counts only; no customer/order data.
create or replace function public.get_frequently_bought_together(
  p_product_id uuid,
  p_limit integer default 4
)
returns table(product_id uuid, co_purchase_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  with paid_lines as (
    select o.id as order_id,
           (line->>'product_id')::uuid as product_id
    from public.orders o
    cross join lateral jsonb_array_elements(o.items) line
    where o.status = 'paid'
      and jsonb_typeof(o.items) = 'array'
      and line ? 'product_id'
  ),
  target_orders as (
    select distinct order_id from paid_lines where product_id = p_product_id
  )
  select pl.product_id, count(distinct pl.order_id) as co_purchase_count
  from paid_lines pl
  join target_orders t on t.order_id = pl.order_id
  join public.products p on p.id = pl.product_id and p.active = true and p.in_stock = true
  where pl.product_id <> p_product_id
  group by pl.product_id
  order by co_purchase_count desc, pl.product_id
  limit greatest(1, least(coalesce(p_limit, 4), 8));
$$;
revoke all on function public.get_frequently_bought_together(uuid, integer) from public;
grant execute on function public.get_frequently_bought_together(uuid, integer) to anon, authenticated, service_role;

create index if not exists orders_paid_status_created_idx on public.orders(created_at desc) where status = 'paid';
