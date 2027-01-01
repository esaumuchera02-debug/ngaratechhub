-- Guest order lookup: reference plus the email OR phone used at checkout.
-- The function is callable only by the server's service role and returns an order id,
-- never customer details. The server then issues the existing private tracking URL.

create or replace function public.lookup_guest_order(
  p_kind text,
  p_reference text,
  p_identifier text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ids uuid[];
  v_ref text;
  v_identifier text;
  v_phone text;
begin
  if auth.role() is distinct from 'service_role'
     or p_kind not in ('shop', 'print')
     or p_reference is null or length(trim(p_reference)) < 6 or length(trim(p_reference)) > 40
     or p_identifier is null or length(trim(p_identifier)) < 7 or length(trim(p_identifier)) > 255 then
    return null;
  end if;

  v_ref := upper(regexp_replace(trim(p_reference), '[^A-Z0-9-]', '', 'gi'));
  v_identifier := lower(trim(p_identifier));
  v_phone := regexp_replace(p_identifier, '\D', '', 'g');

  if position('@' in v_identifier) > 1 then
    v_phone := null;
  else
    -- Normalize Kenyan local (07...), country-code (2547...) and +254 formats.
    if left(v_phone, 3) = '254' then v_phone := substr(v_phone, 4);
    elsif left(v_phone, 1) = '0' then v_phone := substr(v_phone, 2);
    end if;
    if length(v_phone) < 9 or length(v_phone) > 12 then return null; end if;
  end if;

  if p_kind = 'shop' then
    select array_agg(candidate.id) into v_ids
    from (
      select o.id
      from public.orders o
      where left(upper(o.id::text), 8) = left(v_ref, 8)
        and (
          (v_phone is null and o.customer_email is not null and lower(trim(o.customer_email)) = v_identifier)
          or
          (v_phone is not null and regexp_replace(
            case
              when left(regexp_replace(o.customer_phone, '\D', '', 'g'), 3) = '254'
                then substr(regexp_replace(o.customer_phone, '\D', '', 'g'), 4)
              when left(regexp_replace(o.customer_phone, '\D', '', 'g'), 1) = '0'
                then substr(regexp_replace(o.customer_phone, '\D', '', 'g'), 2)
              else regexp_replace(o.customer_phone, '\D', '', 'g')
            end, '\D', '', 'g'
          ) = v_phone)
        )
      limit 2
    ) candidate;
  else
    select array_agg(candidate.id) into v_ids
    from (
      select e.id
      from public.enquiries e
      where e.kind = 'print_order'
        and upper(coalesce(e.print_reference, '')) = v_ref
        and (
          (v_phone is null and e.email is not null and lower(trim(e.email)) = v_identifier)
          or
          (v_phone is not null and regexp_replace(
            case
              when left(regexp_replace(e.phone, '\D', '', 'g'), 3) = '254'
                then substr(regexp_replace(e.phone, '\D', '', 'g'), 4)
              when left(regexp_replace(e.phone, '\D', '', 'g'), 1) = '0'
                then substr(regexp_replace(e.phone, '\D', '', 'g'), 2)
              else regexp_replace(e.phone, '\D', '', 'g')
            end, '\D', '', 'g'
          ) = v_phone)
        )
      limit 2
    ) candidate;
  end if;

  if coalesce(cardinality(v_ids), 0) <> 1 then return null; end if;
  return v_ids[1];
end;
$$;

revoke all on function public.lookup_guest_order(text, text, text) from public, anon, authenticated;
grant execute on function public.lookup_guest_order(text, text, text) to service_role;
