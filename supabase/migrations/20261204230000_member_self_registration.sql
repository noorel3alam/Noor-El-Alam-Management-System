-- Public member applications are stored as pending member records.

insert into public.roles(code,name_en,name_ar)
values ('MEMBER','Member','عضو')
on conflict (code) do update set name_en=excluded.name_en,name_ar=excluded.name_ar;

alter table public.members
  add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null;
alter table public.members alter column member_type set default 'TEMPORARY';
alter table public.members alter column status set default 'PENDING';

drop policy if exists roles_read_member on public.roles;
create policy roles_read_member on public.roles for select to authenticated
using (private.current_app_role() = 'MEMBER');

drop policy if exists members_read_self on public.members;
create policy members_read_self
on public.members for select to authenticated
using (auth_user_id = (select auth.uid()));

drop policy if exists member_phones_read_self on public.member_phones;
create policy member_phones_read_self
on public.member_phones for select to authenticated
using (
  exists (
    select 1 from public.members m
    where m.id = member_phones.member_id
      and m.auth_user_id = (select auth.uid())
  )
);

-- New identities receive MEMBER, never MODERATOR. Existing assignments are preserved.
create or replace function private.handle_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  member_role_id uuid;
  created_member_id uuid;
  first_name_value text;
  last_name_value text;
  display_name_value text;
  phone_value text;
begin
  display_name_value := nullif(btrim(coalesce(new.raw_user_meta_data->>'display_name','')), '');
  insert into public.system_users(id,email,display_name)
  values(new.id,coalesce(new.email,''),display_name_value)
  on conflict(id) do nothing;

  select id into member_role_id from public.roles where code='MEMBER';
  if member_role_id is not null then
    insert into public.user_roles(user_id,role_id)
    values(new.id,member_role_id)
    on conflict(user_id) do nothing;
  end if;

  if new.raw_user_meta_data->>'registration_type' = 'member' then
    first_name_value := nullif(btrim(coalesce(new.raw_user_meta_data->>'first_name','')), '');
    last_name_value := nullif(btrim(coalesce(new.raw_user_meta_data->>'last_name','')), '');
    if first_name_value is null or last_name_value is null then
      raise exception 'Member registration requires first and last name';
    end if;

    insert into public.members(
      auth_user_id, first_name, middle_name, last_name, preferred_name,
      date_of_birth, national_id, member_type, status
    ) values (
      new.id,
      left(first_name_value,100),
      nullif(left(btrim(coalesce(new.raw_user_meta_data->>'middle_name','')),100),''),
      left(last_name_value,100),
      nullif(left(btrim(coalesce(new.raw_user_meta_data->>'preferred_name','')),100),''),
      case
        when coalesce(new.raw_user_meta_data->>'date_of_birth','') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        then (new.raw_user_meta_data->>'date_of_birth')::date
        else null
      end,
      nullif(left(btrim(coalesce(new.raw_user_meta_data->>'national_id','')),40),''),
      'TEMPORARY',
      'PENDING'
    )
    returning id into created_member_id;

    update public.system_users
      set linked_member_id=created_member_id,
          display_name=concat_ws(' ',first_name_value,last_name_value),
          updated_at=now()
      where id=new.id;

    phone_value := nullif(left(btrim(coalesce(new.raw_user_meta_data->>'phone_number','')),40),'');
    if phone_value is not null then
      insert into public.member_phones(member_id,phone_number,is_primary,label)
      values(created_member_id,phone_value,true,'Mobile');
    end if;
  end if;
  -- Do not retain personal application fields in Auth user_metadata/JWT claims.
  update auth.users set raw_user_meta_data=jsonb_build_object('display_name',coalesce(display_name_value,'')) where id=new.id;
  return new;
end;
$function$;

revoke all on function private.handle_auth_user_created() from public, anon, authenticated;
