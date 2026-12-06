-- Store customer fulfilment choices and the server-calculated road delivery charge.
alter table public.orders
  add column if not exists fulfilment_method text not null default 'pickup'
    check (fulfilment_method in ('pickup', 'delivery')),
  add column if not exists delivery_address text,
  add column if not exists delivery_distance_km numeric(8,1),
  add column if not exists delivery_fee_kes integer not null default 0
    check (delivery_fee_kes >= 0);

alter table public.orders
  add constraint orders_delivery_address_required
  check (fulfilment_method <> 'delivery' or (delivery_address is not null and char_length(delivery_address) >= 5));

alter table public.orders
  add constraint orders_pickup_has_no_delivery_fee
  check (fulfilment_method <> 'pickup' or delivery_fee_kes = 0);
