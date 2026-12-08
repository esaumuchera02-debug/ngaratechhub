-- Configure colour availability independently for each compatible phone model.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS model_colours jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.products.model_colours IS
  'Map of compatible phone model names to the colour names available for that model.';
