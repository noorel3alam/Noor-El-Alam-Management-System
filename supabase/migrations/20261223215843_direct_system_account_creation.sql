-- Make every system account addressable by a stable username.
update public.system_users
set username = 'user_' || substr(replace(id::text, '-', ''), 1, 10)
where username is null or btrim(username) = '';

alter table public.system_users
  alter column username set not null;

alter table public.system_user_audit_logs
  drop constraint if exists system_user_audit_logs_action_check;
alter table public.system_user_audit_logs
  add constraint system_user_audit_logs_action_check
  check (action in ('ACCOUNT_INVITED','ACCOUNT_CREATED','ACCOUNT_ROLE_CHANGED','ACCOUNT_ACTIVATED','ACCOUNT_SUSPENDED','ACCOUNT_DELETED'));

create or replace function private.handle_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  member_role_id uuid;
  created_member_id uuid;
  first_name_value text;
  last_name_value text;
  display_name_value text;
  username_value text;
  phone_value text;
  dob_value text;
begin
  display_name_value := nullif(btrim(coalesce(new.raw_user_meta_data->>'display_name','')), '');
  username_value := lower(nullif(btrim(coalesce(new.raw_user_meta_data->>'username','')), ''));
  if username_value is null then
    username_value := 'user_' || substr(replace(new.id::text, '-', ''), 1, 10);
  end if;

  insert into public.system_users(id,email,display_name,username)
  values(new.id,coalesce(new.email,''),display_name_value,username_value)
  on conflict(id) do nothing;

  select id into member_role_id from public.roles where code='MEMBER';
  if member_role_id is not null then
    insert into public.user_roles(user_id,role_id) values(new.id,member_role_id)
    on conflict(user_id) do nothing;
  end if;

  if new.raw_user_meta_data->>'registration_type' = 'member' then
    first_name_value := nullif(btrim(coalesce(new.raw_user_meta_data->>'first_name','')), '');
    last_name_value := nullif(btrim(coalesce(new.raw_user_meta_data->>'last_name','')), '');
    if first_name_value is null or last_name_value is null then
      raise exception 'Member registration requires first and last name';
    end if;
    dob_value := coalesce(new.raw_user_meta_data->>'date_of_birth','');
    insert into public.members(
      auth_user_id,first_name,middle_name,last_name,preferred_name,date_of_birth,national_id,member_type,status
    ) values (
      new.id,left(first_name_value,100),
      nullif(left(btrim(coalesce(new.raw_user_meta_data->>'middle_name','')),100),''),
      left(last_name_value,100),
      nullif(left(btrim(coalesce(new.raw_user_meta_data->>'preferred_name','')),100),''),
      case when dob_value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then dob_value::date else null end,
      nullif(left(btrim(coalesce(new.raw_user_meta_data->>'national_id','')),40),''),
      'TEMPORARY','PENDING'
    ) returning id into created_member_id;
    update public.system_users set linked_member_id=created_member_id,
      display_name=concat_ws(' ',first_name_value,last_name_value),updated_at=now()
      where id=new.id;
    phone_value := nullif(left(btrim(coalesce(new.raw_user_meta_data->>'phone_number','')),40),'');
    if phone_value is not null then
      insert into public.member_phones(member_id,phone_number,is_primary,label)
      values(created_member_id,phone_value,true,'Mobile');
    end if;
  end if;

  -- Keep only the display name in user-editable Auth metadata.
  update auth.users set raw_user_meta_data=jsonb_build_object(
    'display_name',coalesce(display_name_value,'')
  ) where id=new.id;
  return new;
end;
$$;
