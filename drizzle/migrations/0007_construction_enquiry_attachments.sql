-- Construction project enquiry attachments and private file storage.
alter table public.enquiries
  add column if not exists attachments jsonb not null default '[]'::jsonb;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'construction-enquiry-files',
  'construction-enquiry-files',
  false,
  15728640,
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/acad',
    'application/octet-stream'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = 15728640,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can upload construction enquiry files" on storage.objects;
create policy "Public can upload construction enquiry files"
on storage.objects for insert to anon, authenticated
with check (
  bucket_id = 'construction-enquiry-files'
  and (storage.foldername(name))[1] = 'incoming'
);

drop policy if exists "Admins can read construction enquiry files" on storage.objects;
create policy "Admins can read construction enquiry files"
on storage.objects for select to authenticated
using (
  bucket_id = 'construction-enquiry-files'
  and public.has_role(auth.uid(), 'admin')
);
