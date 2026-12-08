-- Reusable product variants managed from the admin product editor.
alter table public.products
  add column if not exists compatible_models text[] not null default '{}',
  add column if not exists available_colours text[] not null default '{}';
