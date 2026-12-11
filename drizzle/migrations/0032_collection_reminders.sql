ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS ready_for_collection_at timestamptz,
  ADD COLUMN IF NOT EXISTS collection_reminder_sent_at timestamptz;

ALTER TABLE public.enquiries
  ADD COLUMN IF NOT EXISTS ready_for_collection_at timestamptz,
  ADD COLUMN IF NOT EXISTS collection_reminder_sent_at timestamptz;

CREATE INDEX IF NOT EXISTS orders_collection_reminder_due_idx
  ON public.orders (ready_for_collection_at)
  WHERE status = 'ready_for_collection' AND fulfilment_method <> 'delivery' AND collection_reminder_sent_at IS NULL;

CREATE INDEX IF NOT EXISTS enquiries_collection_reminder_due_idx
  ON public.enquiries (ready_for_collection_at)
  WHERE kind = 'print_order' AND print_status = 'ready_for_collection' AND collection_reminder_sent_at IS NULL;
