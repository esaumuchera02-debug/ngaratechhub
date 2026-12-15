-- Production schema reconciliation for the three columns referenced by current app code.
-- Safe to run more than once in the Supabase SQL Editor.
-- This is intentionally standalone because the historical Drizzle journal does not
-- include all of the later manually-applied production migrations.

alter table public.customer_referrals
  add column if not exists referrer_phone text,
  add column if not exists referred_phone text;

alter table public.orders
  add column if not exists attachments jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.orders'::regclass
      and conname = 'orders_attachments_array_check'
  ) then
    alter table public.orders
      add constraint orders_attachments_array_check
      check (jsonb_typeof(attachments) = 'array');
  end if;
end;
$$;

alter table public.privacy_requests
  add column if not exists export_storage_path text,
  add column if not exists export_generated_at timestamptz;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('privacy-data-exports', 'privacy-data-exports', false, 10485760, array['application/json'])
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = excluded.allowed_mime_types;

notify pgrst, 'reload schema';
