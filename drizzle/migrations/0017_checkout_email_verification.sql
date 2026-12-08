create table if not exists public.checkout_email_verifications (
  email text primary key,
  phone text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0 and attempts <= 5),
  created_at timestamptz not null default now()
);
alter table public.checkout_email_verifications enable row level security;
revoke all on public.checkout_email_verifications from public, anon, authenticated;
grant all on public.checkout_email_verifications to service_role;

create index if not exists checkout_email_verifications_expires_at_idx
  on public.checkout_email_verifications (expires_at);

-- Verification codes are short-lived and consumed on successful verification.
-- Periodically remove abandoned/expired records.
delete from public.checkout_email_verifications where expires_at < now();
