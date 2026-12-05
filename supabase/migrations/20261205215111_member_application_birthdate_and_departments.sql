alter table public.member_applications
  add column if not exists date_of_birth date;
alter table public.member_applications
  alter column job_title drop not null;

create table if not exists public.member_application_departments (
  application_id uuid not null references public.member_applications(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete restrict,
  assigned_at timestamptz not null default now(),
  primary key (application_id, department_id)
);
create index if not exists member_application_departments_department_idx
  on public.member_application_departments(department_id);

insert into public.member_application_departments(application_id, department_id)
select id, department_id
from public.member_applications
where department_id is not null
on conflict do nothing;

alter table public.member_application_departments enable row level security;
drop policy if exists member_application_departments_staff_read on public.member_application_departments;
create policy member_application_departments_staff_read
  on public.member_application_departments
  for select to authenticated
  using (private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role]));
grant select on public.member_application_departments to authenticated;
revoke all on public.member_application_departments from anon;
