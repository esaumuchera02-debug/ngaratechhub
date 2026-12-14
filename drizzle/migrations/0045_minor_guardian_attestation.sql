-- Store a minimal timestamped adult/parent/guardian attestation for public
-- account, enquiry, print, checkout and review submissions. No date of birth
-- or child's identity document is collected by this control.
alter table public.enquiries
  add column if not exists age_guardian_confirmed_at timestamptz;
alter table public.orders
  add column if not exists age_guardian_confirmed_at timestamptz;
alter table public.product_reviews
  add column if not exists age_guardian_confirmed_at timestamptz;
notify pgrst, 'reload schema';

alter table public.welcome_offer_signups
  add column if not exists age_guardian_confirmed_at timestamptz;
