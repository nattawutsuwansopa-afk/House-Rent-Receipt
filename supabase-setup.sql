-- Run in Supabase Dashboard > SQL Editor for project znqebdbowfieicjszqzy.
-- READ FIRST: Enable Authentication > Providers > Anonymous Sign-ins.
-- Create admin in Authentication > Users and then promote the email at the bottom.
create table if not exists public.app_admins (
 user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.app_settings (
 id integer primary key check (id=1),
 maintenance boolean not null default false,
 message text not null default 'ระบบกำลังปรับปรุงชั่วคราว กรุณากลับมาใช้งานภายหลัง'
);
insert into public.app_settings(id) values (1) on conflict (id) do nothing;
create table if not exists public.app_devices (
 user_id uuid primary key references auth.users(id) on delete cascade,
 profile_name text not null default '',
 last_seen_at timestamptz not null default now(),
 suspended boolean not null default false
);
alter table public.app_admins enable row level security;
alter table public.app_settings enable row level security;
alter table public.app_devices enable row level security;
-- Admin membership can be assigned only with SQL Editor or trusted server code.
create or replace function public.is_app_admin()
returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.app_admins where user_id = (select auth.uid()))
$$;
revoke all on function public.is_app_admin() from public;
grant execute on function public.is_app_admin() to authenticated;

drop policy if exists "Admin sees own membership" on public.app_admins;
create policy "Admin sees own membership" on public.app_admins for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Public reads maintenance status" on public.app_settings;
create policy "Public reads maintenance status" on public.app_settings for select to anon,authenticated using (true);
drop policy if exists "Admin updates maintenance status" on public.app_settings;
create policy "Admin updates maintenance status" on public.app_settings for update to authenticated using ((select public.is_app_admin())) with check ((select public.is_app_admin()));
drop policy if exists "Owner or admin reads device" on public.app_devices;
create policy "Owner or admin reads device" on public.app_devices for select to authenticated using (user_id=(select auth.uid()) or (select public.is_app_admin()));
drop policy if exists "Admin changes suspension" on public.app_devices;
create policy "Admin changes suspension" on public.app_devices for update to authenticated using ((select public.is_app_admin())) with check ((select public.is_app_admin()));
-- A user can register and check their own anonymous browser identity but cannot change suspension.
create or replace function public.report_device(p_name text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); blocked boolean;
begin
 if uid is null then raise exception 'authentication required'; end if;
 insert into public.app_devices(user_id,profile_name,last_seen_at)
 values(uid, left(coalesce(p_name,''),70),now())
 on conflict (user_id) do update set profile_name=excluded.profile_name,last_seen_at=now();
 select suspended into blocked from public.app_devices where user_id=uid;
 return coalesce(blocked,false);
end; $$;
revoke all on function public.report_device(text) from public;
grant execute on function public.report_device(text) to authenticated;
-- No client can insert arbitrary rows or grant themselves admin rights.
revoke insert,update,delete on public.app_admins from anon,authenticated;
revoke insert,delete on public.app_settings from anon,authenticated;
revoke insert,delete on public.app_devices from anon,authenticated;
grant select on public.app_settings to anon,authenticated;
grant select,update on public.app_settings to authenticated;
grant select,update on public.app_devices to authenticated;

-- AFTER CREATING THE ADMIN USER in Authentication > Users:
-- Replace ADMIN_EMAIL@example.com with the admin's actual email and run ONLY this statement.
-- insert into public.app_admins(user_id)
-- select id from auth.users where email = 'ADMIN_EMAIL@example.com'
-- on conflict (user_id) do nothing;
