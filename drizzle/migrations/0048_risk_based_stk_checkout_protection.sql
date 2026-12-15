-- Support the server-side check that prevents repeated STK prompts to a phone
-- while a recent payment request is still initiated or pending.
create index if not exists mpesa_payments_active_phone_created_at_idx
  on public.mpesa_payments (phone_number, created_at desc)
  where status in ('initiated', 'pending');
