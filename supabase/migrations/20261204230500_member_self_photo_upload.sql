-- Allow members to manage only their own private profile photo.
drop policy if exists member_photos_read_self on storage.objects;
create policy member_photos_read_self on storage.objects
for select to authenticated
using (bucket_id='member-photos' and (storage.foldername(name))[1]=(select auth.uid()::text));

drop policy if exists member_photos_insert_self on storage.objects;
create policy member_photos_insert_self on storage.objects
for insert to authenticated
with check (bucket_id='member-photos' and (storage.foldername(name))[1]=(select auth.uid()::text));

drop policy if exists member_photos_delete_self on storage.objects;
create policy member_photos_delete_self on storage.objects
for delete to authenticated
using (bucket_id='member-photos' and (storage.foldername(name))[1]=(select auth.uid()::text));

create or replace function public.update_own_member_photo_path(new_path text)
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

revoke all on function public.update_own_member_photo_path(text) from public,anon;
grant execute on function public.update_own_member_photo_path(text) to authenticated;
