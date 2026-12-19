-- Replace the email-only anonymisation RPC with a verified-phone-aware version.
drop function if exists public.execute_privacy_request_anonymisation(uuid, uuid, text, text);
-- Controlled, auditable anonymisation for verified deletion requests.
-- Financial order/payment evidence and active/retained print-job records are intentionally excluded.
create table if not exists public.privacy_request_actions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.privacy_requests(id) on delete restrict,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  action_type text not null check (action_type in ('anonymisation_completed')),
  affected_counts jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists privacy_request_actions_request_created_idx
  on public.privacy_request_actions(request_id, created_at desc);
alter table public.privacy_request_actions enable row level security;
revoke all on public.privacy_request_actions from public, anon, authenticated;
grant all on public.privacy_request_actions to service_role;

create or replace function public.execute_privacy_request_anonymisation(
  p_request_id uuid,
  p_actor_user_id uuid,
  p_verified_email text,
  p_verified_phone text,
  p_confirmation text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_request public.privacy_requests%rowtype;
  v_email text := lower(trim(coalesce(p_verified_email, '')));
  v_phone text := public.normalize_kenyan_loyalty_phone(p_verified_phone);
  v_counts jsonb := '{}'::jsonb;
  v_rows integer := 0;
  v_reviews integer := 0;
  v_ledger integer := 0;
  v_referrals integer := 0;
  v_carts integer := 0;
  v_preferences integer := 0;
  v_signups integer := 0;
  v_consents integer := 0;
begin
  if p_actor_user_id is null or not public.has_role(p_actor_user_id, 'admin') then
    raise exception 'Admin permission required';
  end if;
  if p_confirmation is distinct from 'ANONYMISE CUSTOMER DATA' then
    raise exception 'Explicit confirmation phrase did not match';
  end if;
  if v_email = '' then raise exception 'A verified customer email is required'; end if;

  select * into v_request
  from public.privacy_requests
  where id = p_request_id
  for update;

  if not found or v_request.request_type <> 'deletion' or v_request.status <> 'in_progress' then
    raise exception 'Only an in-progress deletion request can be processed';
  end if;
  if lower(trim(v_request.email)) <> v_email then
    raise exception 'Verified email does not match the deletion request';
  end if;
  if exists (
    select 1 from public.privacy_request_actions
    where request_id = p_request_id and action_type = 'anonymisation_completed'
  ) then
    raise exception 'An anonymisation action has already been recorded for this request';
  end if;

  -- Remove marketing-only and abandoned-cart data.
  -- Keep a minimal opt-out suppression record so the customer is not re-added
  -- to WhatsApp marketing after their personal contact details are removed.
  update public.customer_whatsapp_consents
  set email = 'privacy-removed+' || user_id::text || '@invalid.example',
      phone = null,
      opted_in = false,
      revoked_at = coalesce(revoked_at, now()),
      updated_at = now()
  where user_id = v_request.user_id;
  get diagnostics v_consents = row_count;
  delete from public.welcome_offer_signups where lower(trim(email)) = v_email;
  get diagnostics v_signups = row_count;
  delete from public.abandoned_carts where lower(trim(customer_email)) = v_email;
  get diagnostics v_carts = row_count;
  delete from public.customer_preferences where lower(trim(email)) = v_email;
  get diagnostics v_preferences = row_count;

  -- Retain reward/accounting ledger entries but sever their direct customer identifiers.
  update public.loyalty_points_ledger
  set customer_email = null, customer_phone = null
  where lower(trim(coalesce(customer_email, ''))) = v_email;
  get diagnostics v_ledger = row_count;

  -- Retain moderation/rating history while removing the reviewer's identity and free text.
  update public.product_reviews
  set customer_name = 'Former customer',
      customer_email = 'privacy-removed+' || id::text || '@invalid.example',
      review_text = 'Review content removed at the customer privacy request.'
  where lower(trim(customer_email)) = v_email;
  get diagnostics v_reviews = row_count;

  -- Remove the customer's attribution details without deleting reward/accounting history.
  update public.customer_referrals
  set referrer_email = case when lower(trim(coalesce(referrer_email, ''))) = v_email
                                 or (v_phone is not null and public.normalize_kenyan_loyalty_phone(referrer_phone) = v_phone)
                            then null else referrer_email end,
      referrer_phone = case when lower(trim(coalesce(referrer_email, ''))) = v_email
                                 or (v_phone is not null and public.normalize_kenyan_loyalty_phone(referrer_phone) = v_phone)
                            then null else referrer_phone end,
      referred_email = case when lower(trim(coalesce(referred_email, ''))) = v_email
                                 or (v_phone is not null and public.normalize_kenyan_loyalty_phone(referred_phone) = v_phone)
                            then null else referred_email end,
      referred_phone = case when lower(trim(coalesce(referred_email, ''))) = v_email
                                 or (v_phone is not null and public.normalize_kenyan_loyalty_phone(referred_phone) = v_phone)
                            then null else referred_phone end
  where lower(trim(coalesce(referrer_email, ''))) = v_email
     or lower(trim(coalesce(referred_email, ''))) = v_email
     or (v_phone is not null and public.normalize_kenyan_loyalty_phone(referrer_phone) = v_phone)
     or (v_phone is not null and public.normalize_kenyan_loyalty_phone(referred_phone) = v_phone);
  get diagnostics v_referrals = row_count;

  v_counts := jsonb_build_object(
    'whatsappConsentRecords', v_consents,
    'welcomeOfferSignups', v_signups,
    'abandonedCarts', v_carts,
    'customerPreferences', v_preferences,
    'loyaltyLedgerRowsAnonymised', v_ledger,
    'productReviewsAnonymised', v_reviews,
    'referralRowsAnonymised', v_referrals,
    'ordersRetainedForFinancialReview', 'not modified',
    'printEnquiriesAndArtwork', 'not modified; separate retention review required',
    'authAccount', 'not deleted; separate account-closure confirmation required'
  );

  insert into public.privacy_request_actions(request_id, actor_user_id, action_type, affected_counts)
  values (p_request_id, p_actor_user_id, 'anonymisation_completed', v_counts);

  update public.privacy_requests
  set status = 'completed',
      admin_notes = concat_ws(E'\n', nullif(admin_notes, ''), 'Anonymisation completed. Audit action recorded; financial order/payment evidence and print records were retained for separate review.'),
      updated_at = now(),
      completed_at = now()
  where id = p_request_id;

  return v_counts;
end;
$$;

revoke all on function public.execute_privacy_request_anonymisation(uuid, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.execute_privacy_request_anonymisation(uuid, uuid, text, text, text) to service_role;
notify pgrst, 'reload schema';
