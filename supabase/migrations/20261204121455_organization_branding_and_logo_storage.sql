create table if not exists public.organization_settings (
  id boolean primary key default true check (id = true),
  logo_url text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

alter table public.organization_settings enable row level security;
grant select, insert, update on public.organization_settings to authenticated;

drop policy if exists organization_settings_read on public.organization_settings;
create policy organization_settings_read
  on public.organization_settings for select to authenticated
  using (private.current_app_role() = any (array['ADMIN'::app_role, 'MODERATOR'::app_role]));

drop policy if exists organization_settings_admin_write on public.organization_settings;
create policy organization_settings_admin_write
  on public.organization_settings for all to authenticated
  using (private.current_app_role() = 'ADMIN'::app_role)
  with check (private.current_app_role() = 'ADMIN'::app_role);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('brand-assets', 'brand-assets', true, 5242880,
  array['image/png','image/jpeg','image/webp','image/svg+xml','image/x-icon','image/vnd.microsoft.icon'])
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists brand_assets_admin_insert on storage.objects;
create policy brand_assets_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'brand-assets' and private.current_app_role() = 'ADMIN'::app_role);

drop policy if exists brand_assets_admin_update on storage.objects;
create policy brand_assets_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'brand-assets' and private.current_app_role() = 'ADMIN'::app_role)
  with check (bucket_id = 'brand-assets' and private.current_app_role() = 'ADMIN'::app_role);

drop policy if exists brand_assets_admin_select on storage.objects;
create policy brand_assets_admin_select on storage.objects
  for select to authenticated
  using (bucket_id = 'brand-assets' and private.current_app_role() = 'ADMIN'::app_role);

drop policy if exists brand_assets_admin_delete on storage.objects;
create policy brand_assets_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'brand-assets' and private.current_app_role() = 'ADMIN'::app_role);
