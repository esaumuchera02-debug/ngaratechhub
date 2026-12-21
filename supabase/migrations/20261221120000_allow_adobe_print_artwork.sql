-- Allow customers to upload common Adobe artwork formats for print jobs.
-- Preserve every MIME type already allowed by the existing bucket configuration.
do $$
declare
  updated_rows integer;
begin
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

  get diagnostics updated_rows = row_count;
  if updated_rows = 0 then
    raise exception 'Storage bucket print-order-files was not found';
  end if;
end;
$$;

notify pgrst, 'reload schema';
