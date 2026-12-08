-- Store a separate uploaded image for every product phone-model + colour combination.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS variant_images jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.products.variant_images IS
  'Nested map of compatible phone model -> colour -> uploaded product image URL.';
