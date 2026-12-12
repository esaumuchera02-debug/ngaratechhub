-- Phone-first Ngara Rewards identity.
-- Existing email-only ledger entries remain intact; phone backfill is performed
-- only where an email has exactly one distinct valid Kenyan phone in paid orders.

create or replace function public.normalize_kenyan_loyalty_phone(p_phone text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  digits text;
begin
  if p_phone is null then return null; end if;
  digits := regexp_replace(p_phone, '[^0-9]', '', 'g');
  if digits ~ '^0[17][0-9]{8}$' then return '254' || substr(digits, 2); end if;
  if digits ~ '^254[17][0-9]{8}$' then return digits; end if;
  if digits ~ '^[17][0-9]{8}$' then return '254' || digits; end if;
  return null;
end;
$$;

alter table public.loyalty_points_ledger
  add column if not exists customer_phone text;

alter table public.loyalty_points_ledger
  alter column customer_email drop not null;

-- Backfill only unambiguous historical email-to-phone relationships.
with unique_customer_phones as (
  select lower(trim(customer_email)) as email,
         min(public.normalize_kenyan_loyalty_phone(customer_phone)) as phone
  from public.orders
  where customer_email is not null and customer_phone is not null and paid_at is not null
  group by lower(trim(customer_email))
  having count(distinct public.normalize_kenyan_loyalty_phone(customer_phone)) = 1
     and min(public.normalize_kenyan_loyalty_phone(customer_phone)) is not null
)
update public.loyalty_points_ledger ledger
set customer_phone = customers.phone
from unique_customer_phones customers
where lower(trim(ledger.customer_email)) = customers.email
  and ledger.customer_phone is null;

create index if not exists loyalty_points_phone_created_idx
  on public.loyalty_points_ledger(customer_phone, created_at desc)
  where customer_phone is not null;

create or replace function public.award_shop_loyalty_points()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  earned integer;
  normalized_email text;
  normalized_phone text;
begin
  if tg_op = 'INSERT' then
    if new.status = 'paid' then
      earned := floor(greatest(coalesce(new.amount_kes, 0), 0) / 100.0)::integer;
    else
      earned := 0;
    end if;
  elsif new.status = 'paid' and old.status is distinct from 'paid' then
    earned := floor(greatest(coalesce(new.amount_kes, 0), 0) / 100.0)::integer;
  else
    earned := 0;
  end if;

  normalized_email := nullif(lower(trim(coalesce(new.customer_email, ''))), '');
  normalized_phone := public.normalize_kenyan_loyalty_phone(new.customer_phone);

  if earned > 0 and (normalized_email is not null or normalized_phone is not null) then
    insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
    values (normalized_email, normalized_phone, new.id, earned, 'paid_order_earn')
    on conflict (order_id, reason) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_award_shop_loyalty_points on public.orders;
create trigger orders_award_shop_loyalty_points
after insert or update of status on public.orders
for each row execute function public.award_shop_loyalty_points();
