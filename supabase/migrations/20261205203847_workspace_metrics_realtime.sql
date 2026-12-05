create or replace function public.can_read_workspace_metrics()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.system_users su
    join public.user_roles ur on ur.user_id = su.id
    join public.roles r on r.id = ur.role_id
    where su.id = (select auth.uid()) and su.is_active is true
      and r.code in ('ADMIN', 'MODERATOR')
  );
$$;
revoke all on function public.can_read_workspace_metrics() from public;
grant execute on function public.can_read_workspace_metrics() to authenticated;
drop policy if exists "Workspace metrics readers" on realtime.messages;
create policy "Workspace metrics readers" on realtime.messages for select to authenticated
using (extension = 'broadcast' and realtime.topic() = 'workspace:metrics' and public.can_read_workspace_metrics());
create or replace function public.broadcast_workspace_metrics()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  perform realtime.send(jsonb_build_object('source', TG_TABLE_NAME, 'operation', TG_OP),
    'metrics_changed', 'workspace:metrics', true);
  return null;
end;
$$;
drop trigger if exists members_workspace_metrics_changed on public.members;
create trigger members_workspace_metrics_changed after insert or update or delete
on public.members for each row execute function public.broadcast_workspace_metrics();
drop trigger if exists applications_workspace_metrics_changed on public.member_applications;
create trigger applications_workspace_metrics_changed after insert or update or delete
on public.member_applications for each row execute function public.broadcast_workspace_metrics();

revoke all on function public.broadcast_workspace_metrics() from public;
