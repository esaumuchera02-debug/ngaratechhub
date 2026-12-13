-- Make welcome-offer signup idempotent by normalized email.
-- Recreate the table safeguards here as well so deployments that missed 0040
-- still receive the required table and public insert policy.
create table if not exists public.welcome_offer_signups (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (char_length(trim(first_name)) between 1 and 80),
  email text not null check (email = lower(trim(email)) and char_length(email) <= 254),
  phone text,
  whatsapp_marketing_opt_in boolean not null default false,
  source text not null default 'shop_welcome_popup',
  created_at timestamptz not null default now()
);

drop index if exists public.welcome_offer_signups_email_unique;
create unique index if not exists welcome_offer_signups_email_unique
  on public.welcome_offer_signups (email);

alter table public.welcome_offer_signups enable row level security;

drop policy if exists "Public can submit welcome offer signup" on public.welcome_offer_signups;
create policy "Public can submit welcome offer signup"
  on public.welcome_offer_signups
  for insert
  to anon, authenticated
  with check (
    char_length(trim(first_name)) between 1 and 80
    and email = lower(trim(email))
    and char_length(email) <= 254
    and (phone is null or char_length(phone) between 9 and 20)
    and source = 'shop_welcome_popup'
  );

revoke all on public.welcome_offer_signups from public, anon, authenticated;
grant insert on public.welcome_offer_signups to anon, authenticated;
grant select, update, delete on public.welcome_offer_signups to service_role;

notify pgrst, 'reload schema';
