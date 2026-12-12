-- A referral attributed by verified phone may have no email. Such a row
-- must not be mistaken for an unused referral-code seed.
drop index if exists public.customer_referrals_unique_seed_code_idx;
create unique index customer_referrals_unique_seed_code_idx
  on public.customer_referrals(referral_code)
  where referred_email is null and referred_phone is null;

drop index if exists public.customer_referrals_one_available_code_per_referrer_idx;
create unique index customer_referrals_one_available_code_per_referrer_idx
  on public.customer_referrals(lower(referrer_email))
  where referred_email is null and referred_phone is null;
