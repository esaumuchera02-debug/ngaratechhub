-- Restore public catalogue reads without allowing anon to execute has_role().
-- Replace SELECT policies only; INSERT/UPDATE/DELETE policies are left untouched.
DO $$
DECLARE
  p record;
BEGIN
  FOR p IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('products', 'product_bundles')
      AND cmd = 'SELECT'
  LOOP
    EXECUTE format(
      'DROP POLICY %I ON %I.%I',
      p.policyname,
      p.schemaname,
      p.tablename
    );
  END LOOP;
END
$$;

-- Public catalogue: this predicate never invokes the internal role helper.
CREATE POLICY "Public read active products"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (active = true);

CREATE POLICY "Admins read all products"
  ON public.products
  FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Public read active product bundles"
  ON public.product_bundles
  FOR SELECT
  TO anon, authenticated
  USING (active = true);

CREATE POLICY "Admins read all product bundles"
  ON public.product_bundles
  FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
