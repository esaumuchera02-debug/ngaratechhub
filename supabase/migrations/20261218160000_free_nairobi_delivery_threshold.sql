ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_fee_waived boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.orders.delivery_fee_waived IS
  'True when the order qualified for the KES 10,000 free Nairobi delivery promotion at checkout.';
