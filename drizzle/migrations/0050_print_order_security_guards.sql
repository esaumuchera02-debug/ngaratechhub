-- Enforce staff self-order and customer-email reassignment protections for print jobs.
-- auth.uid() remains available inside SECURITY DEFINER trigger functions; current_user
-- does not identify the JWT caller there and must not be used for this guard.

create or replace function public.guard_enquiry_self_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_email text;
begin
  if auth.uid() is not null then
    select lower(trim(email))
      into caller_email
    from auth.users
    where id = auth.uid();

    if new.email is distinct from old.email then
      raise exception 'Customer email cannot be reassigned through a print-order update.';
    end if;

    if caller_email is not null
       and lower(trim(coalesce(old.email, ''))) = caller_email
       and (
         new.print_status is distinct from old.print_status
         or new.quote_kes is distinct from old.quote_kes
         or new.deposit_kes is distinct from old.deposit_kes
       ) then
      raise exception 'Staff cannot change the status or quote of their own print order.';
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.guard_enquiry_self_update() from public, anon, authenticated;

drop trigger if exists enquiries_guard_self_update on public.enquiries;
create trigger enquiries_guard_self_update
before update on public.enquiries
for each row execute function public.guard_enquiry_self_update();
