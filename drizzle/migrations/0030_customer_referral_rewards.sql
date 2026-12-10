-- Customer referral rewards. Referral attribution is recorded only for an authenticated customer.
-- Rewards are issued once, by the database, after the referred customer's first qualifying paid order.
create table if not exists public.customer_referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_email text not null check (char_length(referrer_email) between 3 and 255),
  referral_code text not null check (referral_code ~ '^[A-Z0-9]{8}$'),
  referred_email text unique,
  status text not null default 'available' check (status in ('available','pending','rewarded')),
  qualifying_order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now(),
  attributed_at timestamptz,
  rewarded_at timestamptz
);
create index if not exists customer_referrals_code_lookup_idx on public.customer_referrals(referral_code);
create unique index if not exists customer_referrals_unique_seed_code_idx
  on public.customer_referrals(referral_code) where referred_email is null;
create unique index if not exists customer_referrals_one_available_code_per_referrer_idx
  on public.customer_referrals(lower(referrer_email)) where referred_email is null;
create index if not exists customer_referrals_referrer_idx
  on public.customer_referrals(lower(referrer_email), created_at desc);
alter table public.customer_referrals enable row level security;
revoke all on public.customer_referrals from public, anon, authenticated;
grant all on public.customer_referrals to service_role;

create or replace function public.award_customer_referral_points()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  referral public.customer_referrals%rowtype;
begin
  if new.status <> 'paid' or coalesce(new.amount_kes, 0) < 500 then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status = 'paid' then
    return new;
  end if;

  select * into referral
  from public.customer_referrals
  where status = 'pending'
    and lower(trim(referred_email)) = lower(trim(new.customer_email))
  for update;

  if not found then
    return new;
  end if;

  -- Keep the two rewards idempotent even if payment callbacks repeat.
  insert into public.loyalty_points_ledger(customer_email, order_id, points, reason)
  values (lower(trim(referral.referrer_email)), new.id, 100, 'referral_reward_referrer')
  on conflict (order_id, reason) do nothing;

  insert into public.loyalty_points_ledger(customer_email, order_id, points, reason)
  values (lower(trim(referral.referred_email)), new.id, 50, 'referral_reward_referred')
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
