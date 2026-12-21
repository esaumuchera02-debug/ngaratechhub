-- Persist the selected delivery mode and Matatu Stage Parcel handoff details.
alter table public.orders
  add column if not exists delivery_method text,
  add column if not exists parcel_destination text,
  add column if not exists parcel_service text;

alter table public.orders
  drop constraint if exists orders_delivery_method_valid;
alter table public.orders
  add constraint orders_delivery_method_valid
  check (delivery_method is null or delivery_method in ('doorstep_rider', 'matatu_parcel'));

alter table public.orders
  drop constraint if exists orders_matatu_parcel_details_valid;
alter table public.orders
  add constraint orders_matatu_parcel_details_valid
  check (
    delivery_method is distinct from 'matatu_parcel'
    or (
      fulfilment_method = 'delivery'
      and delivery_zone <> 'outside-nairobi'
      and delivery_distance_km is not null
      and delivery_distance_km > 10
      and length(trim(coalesce(parcel_destination, ''))) >= 2
      and length(trim(coalesce(parcel_service, ''))) >= 2
      and delivery_fee_kes = 200
      and delivery_fee_waived = false
    )
  );

notify pgrst, 'reload schema';
