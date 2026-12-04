drop policy if exists member_photos_read_self on storage.objects;
create policy member_photos_read_self on storage.objects
for select to authenticated
using (
  bucket_id='member-photos'
  and (
    (storage.foldername(name))[1]=(select auth.uid()::text)
    or exists (
      select 1 from public.members m
      where m.auth_user_id=(select auth.uid()) and m.profile_photo_path=storage.objects.name
    )
  )
);

drop policy if exists member_photos_delete_self on storage.objects;
create policy member_photos_delete_self on storage.objects
for delete to authenticated
using (
  bucket_id='member-photos'
  and (
    (storage.foldername(name))[1]=(select auth.uid()::text)
    or exists (
      select 1 from public.members m
      where m.auth_user_id=(select auth.uid()) and m.profile_photo_path=storage.objects.name
    )
  )
);
