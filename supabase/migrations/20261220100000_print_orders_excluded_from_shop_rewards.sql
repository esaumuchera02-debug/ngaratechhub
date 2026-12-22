-- Referral qualification counts shop products only (lines backed by a product_id).
-- Order points are defined in 20261221170000_online_printing_discount_and_rewards.sql
-- and include printing. Do not redefine award_shop_loyalty_points() here: running
-- this file after that one would remove printing points.

create or replace function public.eligible_shop_product_subtotal(p_items jsonb)
returns numeric
language sql
immutable
set search_path = public
as $$
  select coalesce(sum(
    case
      when jsonb_typeof(line) = 'object'
        and line ? 'product_id'
        and coalesce(line->>'product_id', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12} coalesce(line->>'unit_price_kes', '') ~ '^[0-9]+(\.[0-9]+)?$'
        and coalesce(line->>'quantity', '') ~ '^[0-9]+$'
      then greatest((line->>'unit_price_kes')::numeric, 0)
           * greatest((line->>'quantity')::numeric, 0)
      else 0
    end
  ), 0)
  from jsonb_array_elements(
    case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end
  ) as entries(line);
$$;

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
  eligible_spend numeric;
begin
  eligible_spend := least(public.eligible_shop_product_subtotal(new.items), greatest(coalesce(new.amount_kes, 0), 0));
  if new.status <> 'paid' or coalesce(eligible_spend, 0) < 500 then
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

  -- Referral rewards remain 100 points to the referrer and 50 to the new customer.
  insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
  values (
    nullif(lower(trim(coalesce(referral.referrer_email, ''))), ''),
    public.normalize_kenyan_loyalty_phone(referral.referrer_phone),
    new.id, 100, 'referral_reward_referrer'
  )
  on conflict (order_id, reason) do nothing;

  insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
  values (
    nullif(lower(trim(coalesce(referral.referred_email, ''))), ''),
    coalesce(order_phone, public.normalize_kenyan_loyalty_phone(referral.referred_phone)),
    new.id, 50, 'referral_reward_referred'
  )
  on conflict (order_id, reason) do nothing;

  update public.customer_referrals
  set status = 'rewarded', qualifying_order_id = new.id, rewarded_at = now()
  where id = referral.id and status = 'pending';

  return new;
end;
$$;

revoke execute on function public.award_customer_referral_points() from public, anon, authenticated;

notify pgrst, 'reload schema';

        and coalesce(line->>'unit_price_kes', '') ~ '^[0-9]+(\.[0-9]+)?$'
        and coalesce(line->>'quantity', '') ~ '^[0-9]+$'
      then greatest((line->>'unit_price_kes')::numeric, 0)
           * greatest((line->>'quantity')::numeric, 0)
      else 0
    end
  ), 0)
  from jsonb_array_elements(
    case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end
  ) as entries(line);
$$;

create or replace function public.award_shop_loyalty_points()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  eligible_spend numeric;
  earned integer;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'paid' then return new; end if;
  elsif new.status <> 'paid' or old.status is not distinct from 'paid' then
    return new;
  end if;

  eligible_spend := least(public.eligible_shop_product_subtotal(new.items), greatest(coalesce(new.amount_kes, 0), 0));
  earned := floor(greatest(coalesce(eligible_spend, 0), 0) / 100.0)::integer;

  if earned > 0 and new.customer_email is not null then
    insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
    values (
      lower(trim(new.customer_email)),
      public.normalize_kenyan_loyalty_phone(new.customer_phone),
      new.id,
      earned,
      'paid_order_earn'
    )
    on conflict (order_id, reason) do nothing;
  end if;
  return new;
end;
$$;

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
  eligible_spend numeric;
begin
  eligible_spend := least(public.eligible_shop_product_subtotal(new.items), greatest(coalesce(new.amount_kes, 0), 0));
  if new.status <> 'paid' or coalesce(eligible_spend, 0) < 500 then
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

  -- Referral rewards remain 100 points to the referrer and 50 to the new customer.
  insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
  values (
    nullif(lower(trim(coalesce(referral.referrer_email, ''))), ''),
    public.normalize_kenyan_loyalty_phone(referral.referrer_phone),
    new.id, 100, 'referral_reward_referrer'
  )
  on conflict (order_id, reason) do nothing;

  insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
  values (
    nullif(lower(trim(coalesce(referral.referred_email, ''))), ''),
    coalesce(order_phone, public.normalize_kenyan_loyalty_phone(referral.referred_phone)),
    new.id, 50, 'referral_reward_referred'
  )
  on conflict (order_id, reason) do nothing;

  update public.customer_referrals
  set status = 'rewarded', qualifying_order_id = new.id, rewarded_at = now()
  where id = referral.id and status = 'pending';

  return new;
end;
$$;

revoke execute on function public.award_shop_loyalty_points() from public, anon, authenticated;
revoke execute on function public.award_customer_referral_points() from public, anon, authenticated;

notify pgrst, 'reload schema';

        and coalesce(line->>'unit_price_kes', '') ~ '^[0-9]+(\.[0-9]+)?$'
        and coalesce(line->>'quantity', '') ~ '^[0-9]+$'
      then greatest((line->>'unit_price_kes')::numeric, 0)
           * greatest((line->>'quantity')::numeric, 0)
      else 0
    end
  ), 0)
  from jsonb_array_elements(
    case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end
  ) as entries(line);
$$;

create or replace function public.award_shop_loyalty_points()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  eligible_spend numeric;
  earned integer;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'paid' then return new; end if;
  elsif new.status <> 'paid' or old.status is not distinct from 'paid' then
    return new;
  end if;

  eligible_spend := least(public.eligible_shop_product_subtotal(new.items), greatest(coalesce(new.amount_kes, 0), 0));
  earned := floor(greatest(coalesce(eligible_spend, 0), 0) / 100.0)::integer;

  if earned > 0 and new.customer_email is not null then
    insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
    values (
      lower(trim(new.customer_email)),
      public.normalize_kenyan_loyalty_phone(new.customer_phone),
      new.id,
      earned,
      'paid_order_earn'
    )
    on conflict (order_id, reason) do nothing;
  end if;
  return new;
end;
$$;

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
  eligible_spend numeric;
begin
  eligible_spend := least(public.eligible_shop_product_subtotal(new.items), greatest(coalesce(new.amount_kes, 0), 0));
  if new.status <> 'paid' or coalesce(eligible_spend, 0) < 500 then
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

  -- Referral rewards remain 100 points to the referrer and 50 to the new customer.
  insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
  values (
    nullif(lower(trim(coalesce(referral.referrer_email, ''))), ''),
    public.normalize_kenyan_loyalty_phone(referral.referrer_phone),
    new.id, 100, 'referral_reward_referrer'
  )
  on conflict (order_id, reason) do nothing;

  insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
  values (
    nullif(lower(trim(coalesce(referral.referred_email, ''))), ''),
    coalesce(order_phone, public.normalize_kenyan_loyalty_phone(referral.referred_phone)),
    new.id, 50, 'referral_reward_referred'
  )
  on conflict (order_id, reason) do nothing;

  update public.customer_referrals
  set status = 'rewarded', qualifying_order_id = new.id, rewarded_at = now()
  where id = referral.id and status = 'pending';

  return new;
end;
$$;

revoke execute on function public.award_shop_loyalty_points() from public, anon, authenticated;
revoke execute on function public.award_customer_referral_points() from public, anon, authenticated;

notify pgrst, 'reload schema';

        and coalesce(line->>'unit_price_kes', '') ~ '^[0-9]+(\.[0-9]+)?$'
        and coalesce(line->>'quantity', '') ~ '^[0-9]+$'
      then greatest((line->>'unit_price_kes')::numeric, 0)
           * greatest((line->>'quantity')::numeric, 0)
      else 0
    end
  ), 0)
  from jsonb_array_elements(
    case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end
  ) as entries(line);
$$;

create or replace function public.award_shop_loyalty_points()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  eligible_spend numeric;
  earned integer;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'paid' then return new; end if;
  elsif new.status <> 'paid' or old.status is not distinct from 'paid' then
    return new;
  end if;

  eligible_spend := least(public.eligible_shop_product_subtotal(new.items), greatest(coalesce(new.amount_kes, 0), 0));
  earned := floor(greatest(coalesce(eligible_spend, 0), 0) / 100.0)::integer;

  if earned > 0 and new.customer_email is not null then
    insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
    values (
      lower(trim(new.customer_email)),
      public.normalize_kenyan_loyalty_phone(new.customer_phone),
      new.id,
      earned,
      'paid_order_earn'
    )
    on conflict (order_id, reason) do nothing;
  end if;
  return new;
end;
$$;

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
  eligible_spend numeric;
begin
  eligible_spend := least(public.eligible_shop_product_subtotal(new.items), greatest(coalesce(new.amount_kes, 0), 0));
  if new.status <> 'paid' or coalesce(eligible_spend, 0) < 500 then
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

  -- Referral rewards remain 100 points to the referrer and 50 to the new customer.
  insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
  values (
    nullif(lower(trim(coalesce(referral.referrer_email, ''))), ''),
    public.normalize_kenyan_loyalty_phone(referral.referrer_phone),
    new.id, 100, 'referral_reward_referrer'
  )
  on conflict (order_id, reason) do nothing;

  insert into public.loyalty_points_ledger(customer_email, customer_phone, order_id, points, reason)
  values (
    nullif(lower(trim(coalesce(referral.referred_email, ''))), ''),
    coalesce(order_phone, public.normalize_kenyan_loyalty_phone(referral.referred_phone)),
    new.id, 50, 'referral_reward_referred'
  )
  on conflict (order_id, reason) do nothing;

  update public.customer_referrals
  set status = 'rewarded', qualifying_order_id = new.id, rewarded_at = now()
  where id = referral.id and status = 'pending';

  return new;
end;
$$;

revoke execute on function public.award_shop_loyalty_points() from public, anon, authenticated;
revoke execute on function public.award_customer_referral_points() from public, anon, authenticated;

notify pgrst, 'reload schema';
