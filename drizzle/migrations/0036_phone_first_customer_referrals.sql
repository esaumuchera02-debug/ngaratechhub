-- Phone-first referrals. Keep legacy email-only attribution intact where no
-- unambiguous verified phone relationship can be established.
alter table public.customer_referrals
  alter column referrer_email drop not null,
  alter column referred_email drop not null,
  add column if not exists referrer_phone text,
  add column if not exists referred_phone text;

-- Backfill only email-to-phone mappings that are unique across paid orders.
with unique_phones as (
  select lower(trim(customer_email)) as email,
         min(public.normalize_kenyan_loyalty_phone(customer_phone)) as phone
  from public.orders
  where customer_email is not null
    and customer_phone is not null
    and paid_at is not null
  group by lower(trim(customer_email))
  having count(distinct public.normalize_kenyan_loyalty_phone(customer_phone)) = 1
     and min(public.normalize_kenyan_loyalty_phone(customer_phone)) is not null
     and (
       select count(distinct lower(trim(o2.customer_email)))
       from public.orders o2
       where public.normalize_kenyan_loyalty_phone(o2.customer_phone) =
             min(public.normalize_kenyan_loyalty_phone(customer_phone))
         and o2.customer_email is not null
         and o2.paid_at is not null
     ) = 1
)
update public.customer_referrals r
set referrer_phone = coalesce(r.referrer_phone, (
      select u.phone from unique_phones u
      where u.email = lower(trim(r.referrer_email))
    )),
    referred_phone = coalesce(r.referred_phone, (
      select u.phone from unique_phones u
      where u.email = lower(trim(r.referred_email))
    ));

create index if not exists customer_referrals_referrer_phone_idx
  on public.customer_referrals(referrer_phone, created_at desc)
  where referrer_phone is not null;
create unique index if not exists customer_referrals_referred_phone_unique_idx
  on public.customer_referrals(referred_phone)
  where referred_phone is not null;
create unique index if not exists customer_referrals_one_seed_per_phone_idx
  on public.customer_referrals(referrer_phone)
  where referred_phone is null and referred_email is null and referrer_phone is not null;

create or replace function public.award_customer_referral_points()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  referral public.customer_referrals%rowtype;
  order_phone text;
  order_email text;
begin
  if new.status <> 'paid' or coalesce(new.amount_kes, 0) < 500 then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status = 'paid' then
    return new;
  end if;

  order_phone := public.normalize_kenyan_loyalty_phone(new.customer_phone);
  order_email := nullif(lower(trim(coalesce(new.customer_email, ''))), '');

  select * into referral
  from public.customer_referrals
  where status = 'pending'
    and (
      (order_phone is not null and referred_phone = order_phone)
      or
      (order_phone is null and referred_phone is null
        and order_email is not null and lower(trim(referred_email)) = order_email)
    )
  for update;

  if not found then return new; end if;

  -- Referral rewards: 100 points to the referrer and 50 to the new customer.
  insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
  values (nullif(lower(trim(coalesce(referral.referrer_email, ''))), ''),
          public.normalize_kenyan_loyalty_phone(referral.referrer_phone),
          new.id, 100, 'referral_reward_referrer')
  on conflict (order_id, reason) do nothing;

  insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
  values (nullif(lower(trim(coalesce(referral.referred_email, ''))), ''),
          coalesce(order_phone, public.normalize_kenyan_loyalty_phone(referral.referred_phone)),
          new.id, 50, 'referral_reward_referred')
  on conflict (order_id, reason) do nothing;

  update public.customer_referrals
  set status = 'rewarded', qualifying_order_id = new.id, rewarded_at = now()
  where id = referral.id and status = 'pending';

  return new;
end;
$$;

revoke execute on function public.award_customer_referral_points() from public, anon, authenticated;
drop trigger if exists orders_award_customer_referral_points on public.orders;
create trigger orders_award_customer_referral_points
after insert or update of status on public.orders
for each row execute function public.award_customer_referral_points();

notify pgrst, 'reload schema';
