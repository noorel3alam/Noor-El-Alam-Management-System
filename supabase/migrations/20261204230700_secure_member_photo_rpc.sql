grant usage on schema private to authenticated;

create or replace function private.update_own_member_photo_path(new_path text)
returns boolean
language plpgsql
security definer
set search_path=''
as $function$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if new_path is null or new_path !~ ('^'||auth.uid()::text||'/[A-Za-z0-9-]+[.](jpg|png|webp)$') then
    raise exception 'Invalid profile photo path';
  end if;
  update public.members
    set profile_photo_path=new_path,updated_at=now()
    where auth_user_id=auth.uid();
  if not found then
    raise exception 'Member profile not found';
  end if;
  return true;
end;
$function$;
revoke all on function private.update_own_member_photo_path(text) from public,anon;
grant execute on function private.update_own_member_photo_path(text) to authenticated;

drop function if exists public.update_own_member_photo_path(text);
create function public.update_own_member_photo_path(new_path text)
returns boolean
language sql
security invoker
set search_path=''
as $function$
  select private.update_own_member_photo_path(new_path);
$function$;
revoke all on function public.update_own_member_photo_path(text) from public,anon;
grant execute on function public.update_own_member_photo_path(text) to authenticated;
