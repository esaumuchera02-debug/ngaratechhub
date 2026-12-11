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

-- Existing orders already waiting for collection should enter the 24-hour queue
-- using their last known fulfilment timestamp (or creation time as a fallback).
UPDATE public.orders
SET ready_for_collection_at = COALESCE(paid_at, created_at)
WHERE status = 'ready_for_collection' AND fulfilment_method <> 'delivery'
  AND ready_for_collection_at IS NULL;

UPDATE public.enquiries
SET ready_for_collection_at = COALESCE(print_updated_at, created_at)
WHERE kind = 'print_order' AND print_status = 'ready_for_collection'
  AND ready_for_collection_at IS NULL;
