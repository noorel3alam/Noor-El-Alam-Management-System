-- Shared departments and teams model
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete restrict,
  name_en text not null check (length(btrim(name_en)) between 2 and 100),
  name_ar text not null check (length(btrim(name_ar)) between 2 and 100),
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint teams_department_name_en_key unique (department_id, name_en)
);
create index if not exists teams_department_id_idx on public.teams(department_id);
create table if not exists public.member_teams (
  member_id uuid not null references public.members(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (member_id, team_id)
);
create index if not exists member_teams_team_id_idx on public.member_teams(team_id);
alter table public.activities add column if not exists department_id uuid references public.departments(id) on delete set null;
alter table public.activities add column if not exists team_id uuid references public.teams(id) on delete set null;
alter table public.tasks add column if not exists department_id uuid references public.departments(id) on delete set null;
alter table public.tasks add column if not exists team_id uuid references public.teams(id) on delete set null;
alter table public.production_members add column if not exists team_id uuid references public.teams(id) on delete set null;
create index if not exists activities_department_id_idx on public.activities(department_id);
create index if not exists activities_team_id_idx on public.activities(team_id);
create index if not exists tasks_department_id_idx on public.tasks(department_id);
create index if not exists tasks_team_id_idx on public.tasks(team_id);
create index if not exists production_members_team_id_idx on public.production_members(team_id);
alter table public.teams enable row level security;
alter table public.member_teams enable row level security;
drop policy if exists teams_read on public.teams;
create policy teams_read on public.teams for select to authenticated using (private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role]));
drop policy if exists teams_insert on public.teams;
create policy teams_insert on public.teams for insert to authenticated with check (private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role]));
drop policy if exists teams_update on public.teams;
create policy teams_update on public.teams for update to authenticated using (private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role])) with check (private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role]));
drop policy if exists teams_delete_admin on public.teams;
create policy teams_delete_admin on public.teams for delete to authenticated using (private.current_app_role() = 'ADMIN'::public.app_role);
drop policy if exists member_teams_read on public.member_teams;
create policy member_teams_read on public.member_teams for select to authenticated using (private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role]));
drop policy if exists member_teams_insert on public.member_teams;
create policy member_teams_insert on public.member_teams for insert to authenticated with check (private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role]));
drop policy if exists member_teams_delete on public.member_teams;
create policy member_teams_delete on public.member_teams for delete to authenticated using (private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role]));
grant select, insert, update, delete on public.teams, public.member_teams to authenticated;
