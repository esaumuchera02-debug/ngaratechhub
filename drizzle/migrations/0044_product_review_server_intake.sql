-- Public review submissions must pass through the server-side rate limit and
-- paid-order verification path. Public read policies remain unchanged.
revoke insert on public.product_reviews from public, anon, authenticated;
grant insert on public.product_reviews to service_role;
notify pgrst, 'reload schema';
