-- Restrict role checks to the caller's own account (service role may check any user).
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.role() <> 'service_role' and _user_id is distinct from auth.uid() then
    return false;
  end if;
  return exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  );
end;
$$;

-- Shared, atomic rate limiting for public endpoints. Keys are server-side hashes,
-- never raw IP addresses. Only service_role can use this table/function.
create table if not exists public.public_rate_limits (
  scope text not null,
  key_hash text not null,
  window_started_at timestamptz not null,
  request_count integer not null default 0,
  primary key (scope, key_hash)
);
alter table public.public_rate_limits enable row level security;
revoke all on public.public_rate_limits from anon, authenticated;
grant all on public.public_rate_limits to service_role;

create or replace function public.consume_public_rate_limit(
  p_scope text,
  p_key_hash text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
begin
  if auth.role() <> 'service_role'
     or p_scope is null or length(p_scope) > 80
     or p_key_hash is null or length(p_key_hash) <> 64
     or p_limit < 1 or p_limit > 1000
     or p_window_seconds < 1 or p_window_seconds > 3600 then
    return false;
  end if;

  insert into public.public_rate_limits(scope, key_hash, window_started_at, request_count)
  values (p_scope, p_key_hash, now(), 1)
  on conflict (scope, key_hash) do update
  set
    request_count = case
      when public.public_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds) then 1
      else public.public_rate_limits.request_count + 1
    end,
    window_started_at = case
      when public.public_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds) then now()
      else public.public_rate_limits.window_started_at
    end
  returning request_count into v_count;

  return v_count <= p_limit;
end;
$$;
revoke all on function public.consume_public_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_public_rate_limit(text, text, integer, integer) to service_role;
