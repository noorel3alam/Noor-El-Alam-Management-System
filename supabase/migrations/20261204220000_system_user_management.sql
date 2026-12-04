-- Account lifecycle audit trail. Only administrators may read it; writes are
-- performed by the trusted manage-system-users Edge Function using the secret key.
create table if not exists public.system_user_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  target_user_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('ACCOUNT_INVITED','ACCOUNT_ROLE_CHANGED','ACCOUNT_ACTIVATED','ACCOUNT_SUSPENDED')),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists system_user_audit_logs_created_at_idx
  on public.system_user_audit_logs(created_at desc);
create index if not exists system_user_audit_logs_target_user_id_idx
  on public.system_user_audit_logs(target_user_id);
alter table public.system_user_audit_logs enable row level security;
drop policy if exists system_user_audit_logs_admin_read on public.system_user_audit_logs;
create policy system_user_audit_logs_admin_read
  on public.system_user_audit_logs for select to authenticated
  using (private.current_app_role() = 'ADMIN'::public.app_role);
revoke all on public.system_user_audit_logs from anon, authenticated;
grant select on public.system_user_audit_logs to authenticated;

-- An account manager must be able to replace/remove a member portrait after
-- uploading a new version. Member photos remain in a private bucket.
drop policy if exists member_photos_delete on storage.objects;
create policy member_photos_delete on storage.objects for delete to authenticated
using (bucket_id='member-photos' and private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role]));
