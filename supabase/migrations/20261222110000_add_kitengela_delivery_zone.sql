-- Allow Kitengela orders (added to the delivery rate list after the original constraint).
alter table public.orders drop constraint if exists orders_delivery_zone_valid;
alter table public.orders add constraint orders_delivery_zone_valid check (
 delivery_zone is null or delivery_zone in (
 'ngara','parklands','pangani','kariokor','nairobi-cbd','starehe','pumwani',
 'westlands','eastleigh','upper-hill','parklands-5th-avenue',
 'kilimani','hurlingham','kileleshwa','south-b','lavington','south-c','madaraka','industrial-area',
 'roysambu','kasarani','muthaiga-north','donholm','kahawa-wendani','embakasi','utawala','langata',
 'karen','ruiru','rongai','syokimau','kitengela','outside-nairobi',
 -- legacy value still present on an existing order
 'ngara_cbd'
 ));

notify pgrst, 'reload schema';
