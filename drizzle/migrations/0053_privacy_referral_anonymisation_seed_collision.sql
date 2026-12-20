-- Keep anonymised referral history out of the available referral-code seed indexes.
-- The anonymisation RPC clears both referred identifiers; without an explicit
-- tombstone status that row becomes a seed row and can collide on referral_code.

alter table public.customer_referrals
  drop constraint if exists customer_referrals_status_check;

alter table public.customer_referrals
  add constraint customer_referrals_status_check
  check (status in ('available', 'pending', 'rewarded', 'anonymised'));

drop index if exists public.customer_referrals_unique_seed_code_idx;
create unique index customer_referrals_unique_seed_code_idx
  on public.customer_referrals(referral_code)
  where referred_email is null
    and referred_phone is null
    and status <> 'anonymised';

drop index if exists public.customer_referrals_one_available_code_per_referrer_idx;
create unique index customer_referrals_one_available_code_per_referrer_idx
  on public.customer_referrals(lower(referrer_email))
  where referred_email is null
    and referred_phone is null
    and status <> 'anonymised';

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

  update public.loyalty_points_ledger
  set customer_email = null, customer_phone = null
  where lower(trim(coalesce(customer_email, ''))) = v_email;
  get diagnostics v_ledger = row_count;

  update public.product_reviews
  set customer_name = 'Former customer',
      customer_email = 'privacy-removed+' || id::text || '@invalid.example',
      review_text = 'Review content removed at the customer privacy request.'
  where lower(trim(customer_email)) = v_email;
  get diagnostics v_reviews = row_count;

  -- Preserve referral reward/audit rows, but mark them as anonymised tombstones.
  -- The seed-code indexes explicitly exclude this status, preventing a cleared
  -- attribution row from becoming an available referral-code seed.
  update public.customer_referrals
  set referrer_email = case
        when lower(trim(coalesce(referrer_email, ''))) = v_email
          or (v_phone is not null and public.normalize_kenyan_loyalty_phone(referrer_phone) = v_phone)
        then null else referrer_email end,
      referrer_phone = case
        when lower(trim(coalesce(referrer_email, ''))) = v_email
          or (v_phone is not null and public.normalize_kenyan_loyalty_phone(referrer_phone) = v_phone)
        then null else referrer_phone end,
      referred_email = case
        when lower(trim(coalesce(referred_email, ''))) = v_email
          or (v_phone is not null and public.normalize_kenyan_loyalty_phone(referred_phone) = v_phone)
        then null else referred_email end,
      referred_phone = case
        when lower(trim(coalesce(referred_email, ''))) = v_email
          or (v_phone is not null and public.normalize_kenyan_loyalty_phone(referred_phone) = v_phone)
        then null else referred_phone end,
      status = 'anonymised'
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
      admin_notes = concat_ws(E'\\n', nullif(admin_notes, ''), 'Anonymisation completed. Audit action recorded; financial order/payment evidence and print records were retained for separate review.'),
      updated_at = now(),
      completed_at = now()
  where id = p_request_id;

  return v_counts;
end;
$$;

revoke all on function public.execute_privacy_request_anonymisation(uuid, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.execute_privacy_request_anonymisation(uuid, uuid, text, text, text) to service_role;
notify pgrst, 'reload schema';
