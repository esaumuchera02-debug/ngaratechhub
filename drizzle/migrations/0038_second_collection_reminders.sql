-- Track the second collection reminder independently from the 24-hour reminder.
alter table public.orders
  add column if not exists collection_reminder_48h_sent_at timestamptz;
alter table public.enquiries
  add column if not exists collection_reminder_48h_sent_at timestamptz;

create index if not exists orders_collection_reminder_48h_due_idx
  on public.orders (ready_for_collection_at)
  where status = 'ready_for_collection'
    and fulfilment_method <> 'delivery'
    and collection_reminder_sent_at is not null
    and collection_reminder_48h_sent_at is null;

create index if not exists enquiries_collection_reminder_48h_due_idx
  on public.enquiries (ready_for_collection_at)
  where kind = 'print_order'
    and print_status = 'ready_for_collection'
    and collection_reminder_sent_at is not null
    and collection_reminder_48h_sent_at is null;
