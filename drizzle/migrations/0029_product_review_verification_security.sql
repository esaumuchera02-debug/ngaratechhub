-- Protect product review verification from direct admin/client edits.
-- Admins may moderate status only; trusted service-role code performs purchase matching.

revoke update on table public.product_reviews from public, anon, authenticated;
grant update (status) on table public.product_reviews to authenticated;

-- The existing RLS moderation policy still limits authenticated updates to admins.
-- Column-level grants prevent those admins from changing verified_purchase,
-- rating, customer identity, review text, product_id, or order_id.

create or replace function public.verify_product_review_purchase(p_review_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_review public.product_reviews%rowtype;
  v_order_id uuid;
begin
  if auth.role() is distinct from 'service_role' or p_review_id is null then
    return false;
  end if;

  select * into v_review
  from public.product_reviews
  where id = p_review_id
  for update;

  if not found then
    return false;
  end if;

  select o.id into v_order_id
  from public.orders o
  where lower(trim(o.customer_email)) = lower(trim(v_review.customer_email))
    and (o.paid_at is not null or o.status = 'paid')
    and jsonb_typeof(o.items) = 'array'
    and exists (
      select 1
      from jsonb_array_elements(case when jsonb_typeof(o.items) = 'array' then o.items else '[]'::jsonb end) as line
      where line->>'product_id' = v_review.product_id::text
    )
  order by coalesce(o.paid_at, o.created_at) desc
  limit 1;

  if v_order_id is null then
    return false;
  end if;

  update public.product_reviews
  set verified_purchase = true,
      order_id = v_order_id
  where id = p_review_id;

  return true;
end;
$$;

revoke all on function public.verify_product_review_purchase(uuid) from public, anon, authenticated;
grant execute on function public.verify_product_review_purchase(uuid) to service_role;

-- Trigger functions are invoked by their owning triggers, not by API clients.
revoke execute on function public.handle_new_user_role() from public, anon, authenticated;
revoke execute on function public.award_shop_loyalty_points() from public, anon, authenticated;

notify pgrst, 'reload schema';
