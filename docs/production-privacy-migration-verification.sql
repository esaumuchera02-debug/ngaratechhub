-- Ngara Tech Hub — production privacy migration verification
-- Run in the Supabase SQL Editor against the PRODUCTION project.
-- This is read-only. It does not apply migrations or change customer data.
-- Expected result: every boolean below is true before enabling the privacy
-- export/anonymisation workflows in production.

select
  to_regclass('public.privacy_requests') is not null
    as privacy_requests_table_present,
  to_regclass('public.privacy_request_actions') is not null
    as privacy_request_actions_table_present,
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'orders'
      and column_name = 'age_guardian_confirmed_at'
  ) as orders_guardian_timestamp_present,
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'enquiries'
      and column_name = 'age_guardian_confirmed_at'
  ) as enquiries_guardian_timestamp_present,
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'product_reviews'
      and column_name = 'age_guardian_confirmed_at'
  ) as reviews_guardian_timestamp_present,
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'welcome_offer_signups'
      and column_name = 'age_guardian_confirmed_at'
  ) as welcome_offer_guardian_timestamp_present,
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'customer_referrals'
      and column_name = 'referrer_phone'
  ) and exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'customer_referrals'
      and column_name = 'referred_phone'
  ) as phone_first_referral_columns_present,
  exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'execute_privacy_request_anonymisation'
      and p.pronargs = 5
      and p.prosecdef
      and pg_get_function_arguments(p.oid) ilike '%p_verified_phone text%'
  ) as phone_aware_admin_anonymisation_rpc_present,
  exists (
    select 1 from storage.buckets
    where id = 'privacy-data-exports' and public = false
  ) as private_privacy_export_bucket_present,
  coalesce((
    select c.relrowsecurity
    from pg_class c
    where c.oid = to_regclass('public.privacy_requests')
  ), false) as privacy_requests_rls_enabled,
  case
    when to_regclass('public.privacy_requests') is null then false
    else not has_table_privilege('anon', 'public.privacy_requests', 'select')
      and not has_table_privilege('authenticated', 'public.privacy_requests', 'select')
  end as privacy_requests_not_directly_readable_by_clients,
  coalesce((
    select c.relrowsecurity
    from pg_class c
    where c.oid = to_regclass('public.privacy_request_actions')
  ), false) as privacy_action_audit_rls_enabled,
  case
    when to_regclass('public.privacy_request_actions') is null then false
    else not has_table_privilege('anon', 'public.privacy_request_actions', 'select')
      and not has_table_privilege('authenticated', 'public.privacy_request_actions', 'select')
  end as privacy_action_audit_not_directly_readable,
  not has_table_privilege('anon', 'public.product_reviews', 'insert')
    and not has_table_privilege('authenticated', 'public.product_reviews', 'insert')
    as public_review_insert_revoked;
