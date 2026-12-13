-- Shop order attachment metadata mirrors the existing enquiry attachment field.
-- Uploaded file bytes must remain in a private Supabase Storage bucket.
alter table public.orders
  add column if not exists attachments jsonb not null default '[]'::jsonb;

alter table public.orders
  drop constraint if exists orders_attachments_array_check;

alter table public.orders
  add constraint orders_attachments_array_check
  check (jsonb_typeof(attachments) = 'array');

notify pgrst, 'reload schema';
