alter table public.members add column if not exists profile_photo_path text;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('member-photos','member-photos',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists member_photos_read on storage.objects;
drop policy if exists member_photos_insert on storage.objects;
drop policy if exists member_photos_update on storage.objects;
drop policy if exists member_photos_delete on storage.objects;
create policy member_photos_read on storage.objects for select to authenticated
using (bucket_id='member-photos' and private.current_app_role() = any(array['ADMIN'::app_role,'MODERATOR'::app_role]));
create policy member_photos_insert on storage.objects for insert to authenticated
with check (bucket_id='member-photos' and private.current_app_role() = any(array['ADMIN'::app_role,'MODERATOR'::app_role]));
create policy member_photos_update on storage.objects for update to authenticated
using (bucket_id='member-photos' and private.current_app_role() = any(array['ADMIN'::app_role,'MODERATOR'::app_role]))
with check (bucket_id='member-photos' and private.current_app_role() = any(array['ADMIN'::app_role,'MODERATOR'::app_role]));
create policy member_photos_delete on storage.objects for delete to authenticated
using (bucket_id='member-photos' and private.current_app_role() = any(array['ADMIN'::app_role,'MODERATOR'::app_role]));