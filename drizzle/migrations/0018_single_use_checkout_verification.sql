create table if not exists public.checkout_email_verified_tokens (
  token_hash text primary key,
  email text not null,
  phone text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.checkout_email_verified_tokens enable row level security;
revoke all on public.checkout_email_verified_tokens from public, anon, authenticated;
grant all on public.checkout_email_verified_tokens to service_role;
create index if not exists checkout_email_verified_tokens_expires_at_idx
  on public.checkout_email_verified_tokens (expires_at);
delete from public.checkout_email_verified_tokens where expires_at < now();
