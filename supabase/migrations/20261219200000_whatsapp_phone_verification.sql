-- Manual WhatsApp ownership verification for customer account phone numbers.
-- Supabase Auth phone_confirmed_at is deliberately not modified: this workflow
-- is shop-reviewed, not a claim that an SMS provider verified the number.
create table if not exists public.customer_phone_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  phone text not null check (phone ~ '^254[17][0-9]{8}$'),
  verification_code_hash text not null,
  status text not null default 'pending' check (status in ('pending', 'verified', 'expired', 'rejected')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  verified_at timestamptz,
  verified_by uuid references auth.users(id) on delete set null,
  sender_phone text
);

create index if not exists customer_phone_verifications_user_created_idx
  on public.customer_phone_verifications(user_id, created_at desc);
create index if not exists customer_phone_verifications_pending_idx
  on public.customer_phone_verifications(created_at desc)
  where status = 'pending';
create index if not exists customer_phone_verifications_verified_idx
  on public.customer_phone_verifications(user_id, verified_at desc)
  where status = 'verified';
create unique index if not exists customer_phone_verifications_one_owner_phone_idx
  on public.customer_phone_verifications(phone)
  where status = 'verified';

alter table public.customer_phone_verifications enable row level security;
revoke all on public.customer_phone_verifications from anon, authenticated;
grant all on public.customer_phone_verifications to service_role;

notify pgrst, 'reload schema';
