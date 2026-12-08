-- Store an image URL for each configured product colour.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS colour_images jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.products.colour_images IS
  'Map of product colour names to their corresponding image URLs.';
