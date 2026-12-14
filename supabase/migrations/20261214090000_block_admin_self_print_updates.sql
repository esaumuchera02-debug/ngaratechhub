-- Applied directly via backend tooling (migration history mismatch). Blocks staff from changing status/quote on their own print jobs.
create or replace function public.guard_enquiry_self_update()
returns trigger language plpgsql security definer set search_path = public
as $$
declare caller_email text;
begin
  if current_user = 'authenticated' then
    select lower(trim(email)) into caller_email from auth.users where id = auth.uid();
    if caller_email is not null and lower(trim(coalesce(old.email, ''))) = caller_email
       and (new.print_status is distinct from old.print_status
         or new.quote_kes is distinct from old.quote_kes
         or new.deposit_kes is distinct from old.deposit_kes
         or new.email is distinct from old.email) then
      raise exception 'Staff cannot change the status or quote of their own print order.';
    end if;
  end if;
  return new;
end; $$;
revoke execute on function public.guard_enquiry_self_update() from public, anon, authenticated;
drop trigger if exists enquiries_guard_self_update on public.enquiries;
create trigger enquiries_guard_self_update before update on public.enquiries
for each row execute function public.guard_enquiry_self_update();
