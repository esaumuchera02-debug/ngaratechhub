-- Audit the first-time capture of a walk-in receipt recipient.
-- Writes are performed only by the server using the Supabase service role.
create table if not exists public.walk_in_receipt_email_audit (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  actor_user_id uuid not null,
  recipient_email text not null,
  action text not null check (action = 'recipient_added'),
  created_at timestamptz not null default now()
);

create index if not exists walk_in_receipt_email_audit_order_created_idx
  on public.walk_in_receipt_email_audit (order_id, created_at desc);

alter table public.walk_in_receipt_email_audit enable row level security;

-- No browser role can read or write this audit trail. The server-side service
-- role bypasses RLS and is the only writer used by emailWalkInReceipt.
revoke all on table public.walk_in_receipt_email_audit from anon, authenticated;
grant all on table public.walk_in_receipt_email_audit to service_role;

-- Atomically set the immutable recipient and record which administrator added it.
create or replace function public.lock_walk_in_receipt_email(
  p_order_id uuid,
  p_actor_user_id uuid,
  p_recipient_email text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_recipient_email is null
     or length(p_recipient_email) > 254
     or p_recipient_email !~* '^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$' then
    raise exception 'Invalid receipt email address';
  end if;

  update public.orders
     set customer_email = lower(trim(p_recipient_email)),
         billing_email = lower(trim(p_recipient_email))
   where id = p_order_id
     and customer_email is null;

  if not found then
    return false;
  end if;

  insert into public.walk_in_receipt_email_audit (
    order_id, actor_user_id, recipient_email, action
  ) values (
    p_order_id, p_actor_user_id, lower(trim(p_recipient_email)), 'recipient_added'
  );

  return true;
end;
$$;

revoke all on function public.lock_walk_in_receipt_email(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.lock_walk_in_receipt_email(uuid, uuid, text) to service_role;
