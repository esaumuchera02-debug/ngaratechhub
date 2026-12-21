-- Allow customers to upload common Adobe artwork formats for print jobs.
-- Preserve every MIME type already allowed by the existing bucket configuration.
update storage.buckets
set allowed_mime_types = (
  select array_agg(distinct mime_type order by mime_type)
  from unnest(
    coalesce(allowed_mime_types, array[]::text[])
    || array[
      'application/postscript',
      'image/vnd.adobe.photoshop',
      'application/illustrator'
    ]::text[]
  ) as allowed(mime_type)
)
where id = 'print-order-files';

-- Keep the PostgREST schema view current after the storage metadata update.
notify pgrst, 'reload schema';
