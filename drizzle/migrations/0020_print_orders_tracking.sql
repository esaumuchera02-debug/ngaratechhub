-- Dedicated print-order tracking fields and private artwork storage.
alter table public.enquiries
  add column if not exists print_reference text,
  add column if not exists tracking_token_hash text,
  add column if not exists print_status text,
  add column if not exists quote_kes integer,
  add column if not exists deposit_kes integer not null default 0,
  add column if not exists print_updated_at timestamptz;

create unique index if not exists enquiries_print_reference_unique
  on public.enquiries(print_reference) where print_reference is not null;
create unique index if not exists enquiries_tracking_token_hash_unique
  on public.enquiries(tracking_token_hash) where tracking_token_hash is not null;
create index if not exists enquiries_print_orders_created_idx
  on public.enquiries(created_at desc) where kind = 'print_order';

alter table public.enquiries
  add constraint enquiries_print_status_check
  check (print_status is null or print_status in (
    'received','reviewing','quoted','awaiting_deposit','approved',
    'in_production','ready_for_collection','completed','cancelled'
  )) not valid;
alter table public.enquiries
  add constraint enquiries_print_quote_nonnegative
  check (quote_kes is null or quote_kes >= 0) not valid;
alter table public.enquiries
  add constraint enquiries_print_deposit_nonnegative
  check (deposit_kes >= 0) not valid;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'print-order-files',
  'print-order-files',
  false,
  52428800,
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = 52428800,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can upload print order files" on storage.objects;
create policy "Public can upload print order files"
on storage.objects for insert to anon, authenticated
with check (
  bucket_id = 'print-order-files'
  and (storage.foldername(name))[1] = 'incoming'
  and array_length(storage.foldername(name), 1) = 2
);

drop policy if exists "Admins can read print order files" on storage.objects;
create policy "Admins can read print order files"
on storage.objects for select to authenticated
using (
  bucket_id = 'print-order-files'
  and public.has_role(auth.uid(), 'admin')
);
