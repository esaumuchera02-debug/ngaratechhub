-- Explicit WhatsApp marketing consent, separate from abandoned-cart recovery consent.
create table if not exists public.customer_whatsapp_consents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  phone text,
  opted_in boolean not null default false,
  consented_at timestamptz,
  revoked_at timestamptz,
  updated_at timestamptz not null default now(),
  check (
    (opted_in = true and phone is not null and consented_at is not null and revoked_at is null)
    or
    (opted_in = false and revoked_at is not null)
  )
);
create index if not exists customer_whatsapp_consents_opted_in_idx
  on public.customer_whatsapp_consents(updated_at desc) where opted_in = true;
alter table public.customer_whatsapp_consents enable row level security;
revoke all on public.customer_whatsapp_consents from public, anon, authenticated;
grant all on public.customer_whatsapp_consents to service_role;
notify pgrst, 'reload schema';
