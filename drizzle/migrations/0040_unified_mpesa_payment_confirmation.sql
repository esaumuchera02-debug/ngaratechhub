-- Centralize the final database transition for a provider-verified M-PESA payment.
-- Callers must verify the Daraja callback or STK query before invoking this RPC.
create or replace function public.confirm_mpesa_order_payment(
  p_order_id uuid,
  p_payment_id uuid,
  p_receipt text default null,
  p_transaction_date text default null,
  p_result_code integer default 0,
  p_result_description text default 'M-PESA payment confirmed'
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  payment_status text;
  order_status text;
begin
  select status into payment_status
  from public.mpesa_payments
  where id = p_payment_id and order_id = p_order_id
  for update;

  if not found or payment_status not in ('initiated', 'pending', 'success') then
    return false;
  end if;

  select status into order_status
  from public.orders
  where id = p_order_id
  for update;

  if not found or order_status in ('cancelled', 'payment_failed') then
    return false;
  end if;

  update public.mpesa_payments
  set status = 'success',
      result_code = coalesce(p_result_code, 0),
      result_description = coalesce(nullif(p_result_description, ''), 'M-PESA payment confirmed'),
      mpesa_receipt_number = coalesce(nullif(p_receipt, ''), mpesa_receipt_number),
      transaction_date = coalesce(nullif(p_transaction_date, ''), transaction_date),
      updated_at = now()
  where id = p_payment_id and order_id = p_order_id;

  update public.orders
  set status = case when status = 'pending_payment' then 'paid' else status end,
      paid_at = coalesce(paid_at, now()),
      payment_method = 'mpesa',
      payment_reference = coalesce(nullif(p_receipt, ''), payment_reference)
  where id = p_order_id
    and status not in ('cancelled', 'payment_failed');

  return true;
end;
$$;

revoke all on function public.confirm_mpesa_order_payment(uuid, uuid, text, text, integer, text) from public, anon, authenticated;
grant execute on function public.confirm_mpesa_order_payment(uuid, uuid, text, text, integer, text) to service_role;

notify pgrst, 'reload schema';
