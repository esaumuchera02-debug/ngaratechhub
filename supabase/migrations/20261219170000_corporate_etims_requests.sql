-- Store customer eTIMS requests without implying that the website fiscalises invoices.
alter table public.orders
  add column if not exists etims_requested boolean not null default false,
  add column if not exists company_name text,
  add column if not exists kra_pin text;

alter table public.enquiries
  add column if not exists etims_requested boolean not null default false,
  add column if not exists company_name text,
  add column if not exists kra_pin text;

alter table public.orders
  drop constraint if exists orders_etims_details_required;
alter table public.orders
  add constraint orders_etims_details_required
  check (
    not etims_requested
    or (
      company_name is not null
      and char_length(trim(company_name)) between 1 and 160
      and kra_pin is not null
      and kra_pin ~ '^[A-Z][0-9]{9}[A-Z]$'
    )
  );

alter table public.enquiries
  drop constraint if exists enquiries_etims_details_required;
alter table public.enquiries
  add constraint enquiries_etims_details_required
  check (
    not etims_requested
    or (
      company_name is not null
      and char_length(trim(company_name)) between 1 and 160
      and kra_pin is not null
      and kra_pin ~ '^[A-Z][0-9]{9}[A-Z]$'
    )
  );

create index if not exists orders_etims_requested_created_idx
  on public.orders (created_at desc)
  where etims_requested = true;
create index if not exists enquiries_etims_requested_created_idx
  on public.enquiries (created_at desc)
  where etims_requested = true;

notify pgrst, 'reload schema';
