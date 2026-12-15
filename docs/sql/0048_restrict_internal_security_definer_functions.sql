-- Restrict the two SECURITY DEFINER helpers to trusted internal execution.
-- Trigger invocation is unaffected by revoking direct EXECUTE from API roles.
do $$
declare
  v_function record;
  v_found integer := 0;
begin
  for v_function in
    select p.oid,
           n.nspname as schema_name,
           p.proname as function_name,
           pg_get_function_identity_arguments(p.oid) as identity_args
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('handle_new_user_role', 'refund_shop_loyalty_redemption')
      and p.prokind = 'f'
  loop
    v_found := v_found + 1;
    execute format(
      'revoke all privileges on function %I.%I(%s) from public, anon, authenticated',
      v_function.schema_name,
      v_function.function_name,
      v_function.identity_args
    );
    execute format(
      'grant execute on function %I.%I(%s) to service_role',
      v_function.schema_name,
      v_function.function_name,
      v_function.identity_args
    );
  end loop;

  if v_found = 0 then
    raise exception 'Expected SECURITY DEFINER functions were not found in public schema';
  end if;
end;
$$;

notify pgrst, 'reload schema';
