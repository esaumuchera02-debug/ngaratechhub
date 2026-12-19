-- Auditable payment components for Admin Counter split M-PESA + cash sales.
create table if not exists public.walk_in_payment_allocations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  payment_method text not null check (payment_method in ('mpesa','cash')),
  amount_kes integer not null check (amount_kes > 0),
  status text not null check (status in ('pending','paid','failed')),
  payment_reference text,
  mpesa_payment_id uuid references public.mpesa_payments(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint walk_in_payment_allocations_order_method_unique unique(order_id, payment_method)
);
create index if not exists walk_in_payment_allocations_order_idx
  on public.walk_in_payment_allocations(order_id, created_at);
alter table public.walk_in_payment_allocations enable row level security;

create or replace function public.confirm_walk_in_split_payment(
  p_order_id uuid,
  p_payment_id uuid,
  p_receipt text,
  p_transaction_date text,
  p_result_code integer,
  p_result_description text
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_payment public.mpesa_payments%rowtype;
  v_order public.orders%rowtype;
  v_allocation public.walk_in_payment_allocations%rowtype;
  v_paid_total integer;
begin
  select * into v_payment from public.mpesa_payments
    where id = p_payment_id and order_id = p_order_id for update;
  if not found then raise exception 'M-PESA payment not found'; end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Walk-in order not found'; end if;
  select * into v_allocation from public.walk_in_payment_allocations
    where order_id = p_order_id and payment_method = 'mpesa' for update;
  if not found or v_allocation.mpesa_payment_id is distinct from p_payment_id then
    raise exception 'Split payment allocation mismatch';
  end if;
  if v_payment.status <> 'success' then
    update public.mpesa_payments set status = 'success',
      mpesa_receipt_number = coalesce(p_receipt, mpesa_receipt_number),
      transaction_date = coalesce(p_transaction_date, transaction_date),
      result_code = p_result_code,
      result_description = p_result_description,
      updated_at = now()
    where id = p_payment_id;
  end if;
  update public.walk_in_payment_allocations set status = 'paid',
    payment_reference = coalesce(p_receipt, payment_reference), updated_at = now()
    where id = v_allocation.id;
  select coalesce(sum(amount_kes),0)::integer into v_paid_total
    from public.walk_in_payment_allocations
    where order_id = p_order_id and status = 'paid';
  if v_paid_total >= v_order.amount_kes and v_order.status in ('pending_payment','payment_failed') then
    update public.orders set status = 'paid', paid_at = coalesce(paid_at, now()),
      payment_method = 'split', payment_reference = null
      where id = p_order_id;
    return true;
  end if;
  return false;
end;
$$;
revoke all on function public.confirm_walk_in_split_payment(uuid,uuid,text,text,integer,text) from public, anon, authenticated;
grant execute on function public.confirm_walk_in_split_payment(uuid,uuid,text,text,integer,text) to service_role;

notify pgrst, 'reload schema';
