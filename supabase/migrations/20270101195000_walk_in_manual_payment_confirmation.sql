-- Idempotently record trusted walk-in cash and direct-Till payments.
-- M-PESA payments continue to require provider verification before confirmation.
create or replace function public.record_walk_in_manual_payment(
  p_order_id uuid,
  p_payment_method text,
  p_payment_reference text default null
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_reference text;
begin
  if p_payment_method not in ('cash', 'direct_till') then
    raise exception 'Unsupported manual walk-in payment method';
  end if;

  v_reference := nullif(upper(trim(coalesce(p_payment_reference, ''))), '');
  if p_payment_method = 'direct_till' and v_reference is null then
    raise exception 'A Till transaction reference is required';
  end if;
  if p_payment_method = 'cash' then
    v_reference := null;
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then return false; end if;

  if not exists (
    select 1
    from jsonb_array_elements(
      case when jsonb_typeof(v_order.items) = 'array' then v_order.items else '[]'::jsonb end
    ) as entries(item)
    where coalesce(item->>'sale_type', '') like 'walk_in%'
  ) then
    return false;
  end if;

  -- Repeated requests with the same payment details are safe and idempotent.
  if v_order.status in ('paid', 'processing', 'ready_for_collection', 'ready_for_dispatch', 'shipped', 'delivered', 'completed') then
    return v_order.payment_method = p_payment_method
      and v_order.payment_reference is not distinct from v_reference;
  end if;

  if v_order.status <> 'pending_payment' or v_order.payment_method is not null then
    return false;
  end if;

  update public.orders
  set status = 'paid',
      paid_at = coalesce(paid_at, now()),
      payment_method = p_payment_method,
      payment_reference = v_reference
  where id = p_order_id;

  return true;
end;
$$;

revoke all on function public.record_walk_in_manual_payment(uuid, text, text) from public, anon, authenticated;
grant execute on function public.record_walk_in_manual_payment(uuid, text, text) to service_role;

notify pgrst, 'reload schema';
