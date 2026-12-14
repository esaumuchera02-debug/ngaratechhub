-- Secure customer access-request data exports.
-- Files are private; only authenticated server functions using service_role may create
-- short-lived download URLs after checking the request owner and completion state.
alter table public.privacy_requests
  add column if not exists export_storage_path text,
  add column if not exists export_generated_at timestamptz;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('privacy-data-exports', 'privacy-data-exports', false, 10485760, array['application/json'])
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = excluded.allowed_mime_types;

-- No client storage policies are created. Browser users cannot list, read, or write
-- exports directly; the server issues short-lived signed URLs after ownership checks.
notify pgrst, 'reload schema';
