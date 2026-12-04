-- Allow members to read only their own organizational assignments in the member portal.
drop policy if exists member_departments_read on public.member_departments;
create policy member_departments_read on public.member_departments for select to authenticated
using (
  private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role])
  or exists (select 1 from public.members m where m.id=member_departments.member_id and m.auth_user_id=(select auth.uid()))
);
drop policy if exists member_teams_read on public.member_teams;
create policy member_teams_read on public.member_teams for select to authenticated
using (
  private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role])
  or exists (select 1 from public.members m where m.id=member_teams.member_id and m.auth_user_id=(select auth.uid()))
);
drop policy if exists departments_read on public.departments;
create policy departments_read on public.departments for select to authenticated
using (
  private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role])
  or exists (select 1 from public.member_departments md join public.members m on m.id=md.member_id where md.department_id=departments.id and m.auth_user_id=(select auth.uid()))
);
drop policy if exists teams_read on public.teams;
create policy teams_read on public.teams for select to authenticated
using (
  private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role])
  or exists (select 1 from public.member_teams mt join public.members m on m.id=mt.member_id where mt.team_id=teams.id and m.auth_user_id=(select auth.uid()))
);
