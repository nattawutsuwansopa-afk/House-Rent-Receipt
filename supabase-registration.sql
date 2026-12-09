
-- Follow-up migration: list registered accounts safely for app administrators only.
create or replace function public.admin_registered_users()
returns table(user_id uuid, email text, display_name text, registered_at timestamptz, last_login_at timestamptz,
              profile_name text, last_seen_at timestamptz, suspended boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
 if not public.is_app_admin() then raise exception 'not authorized'; end if;
 return query select u.id, u.email::text, coalesce(u.raw_user_meta_data->>'display_name',''),
 u.created_at, u.last_sign_in_at, d.profile_name, d.last_seen_at, coalesce(d.suspended,false)
 from auth.users u left join public.app_devices d on d.user_id=u.id
 where coalesce(u.is_anonymous,false)=false
 order by u.created_at desc limit 500;
end; $$;
revoke all on function public.admin_registered_users() from public;
grant execute on function public.admin_registered_users() to authenticated;
-- App checks suspension upon login and remote maintenance. For full secure revocation
-- of locally cached receipts, a server-side permission model and encrypted storage are required.
