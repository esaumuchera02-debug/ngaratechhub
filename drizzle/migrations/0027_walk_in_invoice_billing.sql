-- Walk-in invoice billing details. These fields are optional for ordinary retail customers.
alter table public.orders
  add column if not exists company_name text,
  add column if not exists kra_pin text,
  add column if not exists billing_contact_person text,
  add column if not exists billing_email text,
  add column if not exists billing_address text;

alter table public.orders
  add constraint orders_company_name_length check (company_name is null or char_length(company_name) <= 160),
  add constraint orders_kra_pin_length check (kra_pin is null or char_length(kra_pin) <= 20),
  add constraint orders_billing_contact_person_length check (billing_contact_person is null or char_length(billing_contact_person) <= 100),
  add constraint orders_billing_email_length check (billing_email is null or char_length(billing_email) <= 254),
  add constraint orders_billing_address_length check (billing_address is null or char_length(billing_address) <= 300);
