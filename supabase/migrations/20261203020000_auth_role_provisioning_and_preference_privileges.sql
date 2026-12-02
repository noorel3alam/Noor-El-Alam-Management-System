-- Assign new Auth identities the least-privileged application role.
-- The first administrator must still be promoted through trusted SQL.
create or replace function private.handle_auth_user_created()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare moderator_role_id uuid;
begin
 insert into public.system_users(id,email,display_name)
 values(new.id,coalesce(new.email,''),nullif(new.raw_user_meta_data->>'display_name',''))
 on conflict(id) do nothing;
 select id into moderator_role_id from public.roles where code='MODERATOR';
 if moderator_role_id is not null then
  insert into public.user_roles(user_id,role_id) values(new.id,moderator_role_id) on conflict do nothing;
 end if;
 return new;
end;
$$;

-- Restrict self-service updates to preference columns only. A row-wide
-- self-update policy would also permit changing account metadata.
drop policy if exists system_users_self_preferences_update on public.system_users;
revoke update on table public.system_users from authenticated;
grant update (preferred_locale,preferred_theme) on table public.system_users to authenticated;
