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
