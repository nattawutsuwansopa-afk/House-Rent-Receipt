-- Run once in the same Supabase project after the prior supabase-setup.sql and supabase-registration.sql.
-- Register activity for the authenticated user, without overwriting their last profile name.
create or replace function public.report_login()
returns boolean
language plpgsql security definer set search_path = '' as $$
declare blocked boolean;
begin
  if (auth.uid() is null) then raise exception 'authentication required'; end if;
  insert into public.app_devices(user_id, profile_name, last_seen_at)
    values (auth.uid(), '', now())
    on conflict (user_id) do update set last_seen_at = now();
  select suspended into blocked from public.app_devices where user_id = auth.uid();
  return coalesce(blocked, false);
end; $$;
revoke all on function public.report_login() from public;
grant execute on function public.report_login() to authenticated;
