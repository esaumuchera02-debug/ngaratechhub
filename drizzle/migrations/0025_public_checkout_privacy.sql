-- Tighten anonymous print-order inserts so clients cannot set staff-only
-- quotation, deposit, or approval fields.
alter table public.enquiries
  alter column deposit_kes drop not null,
  alter column deposit_kes drop default;

drop policy if exists "Anyone can submit" on public.enquiries;
create policy "Anyone can submit"
  on public.enquiries
  for insert to anon, authenticated
  with check (
    status = 'new'
    and quote_kes is null
    and deposit_kes is null
    and (
      (kind = 'print_order' and print_status = 'received')
      or (kind is distinct from 'print_order' and print_status is null)
    )
  );

-- Co-purchase recommendations only appear after at least three distinct paid
-- orders contain both products. This prevents a single customer's basket from
-- revealing a purchase relationship.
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
    where o.paid_at is not null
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
  having count(distinct pl.order_id) >= 3
  order by co_purchase_count desc, pl.product_id
  limit greatest(1, least(coalesce(p_limit, 4), 8));
$$;
revoke all on function public.get_frequently_bought_together(uuid, integer) from public;
grant execute on function public.get_frequently_bought_together(uuid, integer) to anon, authenticated, service_role;
